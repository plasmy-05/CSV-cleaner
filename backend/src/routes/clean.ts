import { Router, Request, Response } from 'express';
import multer from 'multer';
import { CleaningEngine, createCleaningJob } from '../services/cleaningEngine';
import { CleaningOptions } from '../types';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  },
});

function parseCleaningOptions(body: any): CleaningOptions {
  return {
    locale: body.locale || 'en-IN',
    dateFormat: body.dateFormat || 'YYYY-MM-DD',
    phoneFormat: body.phoneFormat || '+91 XXXXX XXXXX',
    removeBlankRows: body.removeBlankRows !== 'false',
    trimWhitespace: body.trimWhitespace !== 'false',
    collapseInternalSpaces: body.collapseInternalSpaces !== 'false',
    normalizeDates: body.normalizeDates !== 'false',
    normalizePhones: body.normalizePhones !== 'false',
    normalizeNames: body.normalizeNames !== 'false',
    removeDuplicates: body.removeDuplicates !== 'false',
    duplicateKeyColumns: body.duplicateKeyColumns ? JSON.parse(body.duplicateKeyColumns) : undefined,
    fuzzyNameThreshold: parseFloat(body.fuzzyNameThreshold) || 0.85,
  };
}

router.post('/clean', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' });
    }

    const csvContent = req.file.buffer.toString('utf-8');
    const options = parseCleaningOptions(req.body);

    const jobId = await createCleaningJob(req.file.originalname, csvContent, options);
    const engine = new CleaningEngine(options);
    const result = await engine.clean(csvContent, jobId);

    res.json({
      jobId,
      ...result,
    });
  } catch (error) {
    console.error('Cleaning error:', error);
    res.status(500).json({ error: 'Failed to clean CSV', details: error instanceof Error ? error.message : 'Unknown error' });
  }
});

router.post('/clean/json', async (req: Request, res: Response) => {
  try {
    const { csvContent, options } = req.body;
    if (!csvContent) {
      return res.status(400).json({ error: 'csvContent is required' });
    }

    const cleaningOptions = options || {};
    const engine = new CleaningEngine(cleaningOptions);
    const result = await engine.clean(csvContent);

    res.json(result);
  } catch (error) {
    console.error('Cleaning error:', error);
    res.status(500).json({ error: 'Failed to clean CSV', details: error instanceof Error ? error.message : 'Unknown error' });
  }
});

router.post('/export', async (req: Request, res: Response) => {
  try {
    const { jobId, format } = req.body;
    if (!jobId) {
      return res.status(400).json({ error: 'jobId is required' });
    }

    const job = await prisma.cleaningJob.findUnique({ where: { id: jobId } });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const changeLog = JSON.parse(job.changeReport);
    const summary = JSON.parse(job.summary);

    if (format === 'change-report-csv') {
      const csvHeaders = ['rowNumber', 'columnName', 'ruleTriggered', 'originalValue', 'cleanedValue', 'reason', 'timestamp'];
      const csvRows = changeLog.map((entry: any) => csvHeaders.map(h => entry[h] || ''));
      const csv = [csvHeaders.join(','), ...csvRows.map((r: any[]) => r.map((v: any) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="change-report-${jobId}.csv"`);
      return res.send(csv);
    }

    if (format === 'change-report-json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="change-report-${jobId}.json"`);
      return res.json(changeLog);
    }

    if (format === 'cleaned-csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="cleaned-${job.originalFilename}"`);
      return res.send(job.cleanedContent);
    }

    res.status(400).json({ error: 'Invalid format. Use: cleaned-csv, change-report-csv, or change-report-json' });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export', details: error instanceof Error ? error.message : 'Unknown error' });
  }
});

router.get('/jobs', async (req: Request, res: Response) => {
  try {
    const jobs = await prisma.cleaningJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        originalFilename: true,
        status: true,
        createdAt: true,
        summary: true,
      },
    });
    res.json(jobs);
  } catch (error) {
    console.error('Jobs fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

router.get('/jobs/:id', async (req: Request, res: Response) => {
  try {
    const job = await prisma.cleaningJob.findUnique({
      where: { id: req.params.id },
    });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (error) {
    console.error('Job fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

router.post('/jobs/:id/resolve', async (req: Request, res: Response) => {
  try {
    const { resolutions } = req.body;
    const job = await prisma.cleaningJob.findUnique({ where: { id: req.params.id } });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    for (const resolution of resolutions) {
      await prisma.userResolution.create({
        data: {
          jobId: job.id,
          type: resolution.type,
          originalValue: resolution.originalValue,
          resolvedValue: resolution.resolvedValue,
          rowIndex: resolution.rowIndex,
          columnName: resolution.columnName,
        },
      });
    }

    const engine = new CleaningEngine({
      locale: job.locale,
      dateFormat: job.dateFormat === 'DD_MM_YYYY' ? 'DD/MM/YYYY' : job.dateFormat === 'MM_DD_YYYY' ? 'MM/DD/YYYY' : 'YYYY-MM-DD',
      phoneFormat: job.phoneFormat === 'PLUS_91_COMPACT' ? '+91XXXXXXXXXX' : '+91 XXXXX XXXXX',
    });

    const result = await engine.clean(job.originalContent, job.id);
    res.json(result);
  } catch (error) {
    console.error('Resolution error:', error);
    res.status(500).json({ error: 'Failed to apply resolutions' });
  }
});

export default router;