import {
  ParsedCSV,
  CSVRow,
  ChangeLogEntry,
  CleaningSummary,
  CleanResult,
  CleaningOptions,
  RuleType,
  AmbiguousDateResolution,
  NameCluster,
  PhoneNormalizationResult,
} from '../types';
import { parseCSV, generateCSV } from '../utils/csvParser';
import { normalizeDate, formatDateForOutput, DateNormalizationResult } from '../utils/dateNormalizer';
import { normalizePhone, detectPhoneColumn } from '../utils/phoneNormalizer';
import {
  normalizeName,
  findNameClusters,
  applyNameClusterResolution,
} from '../utils/nameNormalizer';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class CleaningEngine {
  private options: CleaningOptions;
  private changeLog: ChangeLogEntry[] = [];
  private rowOffset = 0;

  constructor(options: Partial<CleaningOptions> = {}) {
    this.options = {
      locale: options.locale || 'en-IN',
      dateFormat: options.dateFormat || 'YYYY-MM-DD',
      phoneFormat: options.phoneFormat || '+91 XXXXX XXXXX',
      removeBlankRows: options.removeBlankRows !== false,
      trimWhitespace: options.trimWhitespace !== false,
      collapseInternalSpaces: options.collapseInternalSpaces !== false,
      normalizeDates: options.normalizeDates !== false,
      normalizePhones: options.normalizePhones !== false,
      normalizeNames: options.normalizeNames !== false,
      removeDuplicates: options.removeDuplicates !== false,
      duplicateKeyColumns: options.duplicateKeyColumns,
      fuzzyNameThreshold: options.fuzzyNameThreshold || 0.85,
    };
  }

  async clean(csvContent: string, jobId?: string): Promise<CleanResult> {
    this.changeLog = [];
    this.rowOffset = 0;

    const parsed = parseCSV(csvContent);
    const originalRowCount = parsed.rows.length;

    let rows = parsed.rows.map(row => this.cloneRow(row));
    let headers = parsed.headers;

    rows = this.removeBlankRows(rows, headers);
    rows = this.trimAndCollapseWhitespace(rows, headers);

    if (this.options.normalizeDates) {
      rows = this.normalizeDates(rows, headers);
    }

    if (this.options.normalizePhones) {
      rows = this.normalizePhones(rows, headers);
    }

    let nameClusters: NameCluster[] = [];
    if (this.options.normalizeNames) {
      const result = this.normalizeNames(rows, headers);
      rows = result.rows;
      nameClusters = result.clusters;
    }

    rows = this.removeDuplicates(rows, headers);

    const cleanedRowCount = rows.length;
    const cleanedCSV = generateCSV(headers, rows);

    const summary = this.generateSummary(originalRowCount, cleanedRowCount, headers);

    if (jobId) {
      await this.persistJob(jobId, csvContent, cleanedCSV, summary, nameClusters);
    }

    return {
      cleanedCSV,
      changeLog: this.changeLog,
      summary,
      originalRowCount,
      cleanedRowCount,
    };
  }

  private cloneRow(row: CSVRow): CSVRow {
    return { ...row };
  }

  private removeBlankRows(rows: CSVRow[], headers: string[]): CSVRow[] {
    if (!this.options.removeBlankRows) return rows;

    const cleaned: CSVRow[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const isBlank = headers.every(h => !row[h] || row[h].trim() === '');

      if (isBlank) {
        this.logChange(i + 1, '', 'blank_row_removed', JSON.stringify(row), '', 'Row contains only empty/whitespace cells');
      } else {
        cleaned.push(row);
      }
    }
    return cleaned;
  }

  private trimAndCollapseWhitespace(rows: CSVRow[], headers: string[]): CSVRow[] {
    if (!this.options.trimWhitespace && !this.options.collapseInternalSpaces) return rows;

    return rows.map((row, rowIndex) => {
      const newRow: CSVRow = {};
      for (const header of headers) {
        let value = row[header] || '';
        const original = value;

        if (this.options.trimWhitespace) {
          value = value.trim();
        }

        if (this.options.collapseInternalSpaces) {
          value = value.replace(/\s{2,}/g, ' ');
        }

        if (value !== original) {
          const rule: RuleType = this.options.trimWhitespace && !this.options.collapseInternalSpaces
            ? 'whitespace_trimmed'
            : this.options.collapseInternalSpaces && !this.options.trimWhitespace
            ? 'internal_spaces_collapsed'
            : 'whitespace_trimmed';
          this.logChange(rowIndex + 1, header, rule, original, value, 'Whitespace normalized');
        }

        newRow[header] = value;
      }
      return newRow;
    });
  }

  private normalizeDates(rows: CSVRow[], headers: string[]): CSVRow[] {
    const dateColumns = this.detectDateColumns(headers, rows);

    return rows.map((row, rowIndex) => {
      const newRow = { ...row };
      for (const col of dateColumns) {
        const value = row[col];
        if (!value || value.trim() === '') continue;

        const result = normalizeDate(value, this.options.locale, this.options.dateFormat === 'DD/MM/YYYY' ? 'DD/MM/YYYY' : 'MM/DD/YYYY');
        const outputValue = formatDateForOutput(result.normalized, this.options.dateFormat);

        if (outputValue !== value) {
          let rule: RuleType = 'date_normalized';
          let reason = `Date normalized from ${result.formatUsed} to ${this.options.dateFormat}`;

          if (result.isAmbiguous) {
            rule = 'ambiguous_date_resolved';
            reason = `Ambiguous date ${value} resolved as ${result.assumedFormat} (locale: ${this.options.locale})`;
          } else if (!result.isValid) {
            rule = 'invalid_date_flagged';
            reason = `Invalid/unparseable date format: ${value}`;
          }

          this.logChange(rowIndex + 1, col, rule, value, outputValue, reason);
          newRow[col] = outputValue;
        }
      }
      return newRow;
    });
  }

  private detectDateColumns(headers: string[], rows: CSVRow[]): string[] {
    const dateKeywords = ['date', 'dob', 'birth', 'created', 'updated', 'modified', 'timestamp', 'time', 'joined', 'hired'];
    const candidates = headers.filter(h =>
      dateKeywords.some(kw => h.toLowerCase().includes(kw))
    );

    const detected: string[] = [];
    for (const col of candidates) {
      let dateLikeCount = 0;
      for (const row of rows.slice(0, Math.min(50, rows.length))) {
        const val = row[col]?.trim();
        if (val && this.looksLikeDate(val)) {
          dateLikeCount++;
        }
      }
      if (dateLikeCount > 0) detected.push(col);
    }
    return detected;
  }

  private looksLikeDate(value: string): boolean {
    const patterns = [
      /^\d{4}-\d{2}-\d{2}$/,
      /^\d{2}[-\/\.]\d{2}[-\/\.]\d{4}$/,
      /^\d{1,2}[-\/\.]\d{1,2}[-\/\.]\d{4}$/,
      /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}$/,
      /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}$/,
    ];
    return patterns.some(p => p.test(value.trim()));
  }

  private normalizePhones(rows: CSVRow[], headers: string[]): CSVRow[] {
    const phoneColumn = detectPhoneColumn(headers);

    if (!phoneColumn) return rows;

    return rows.map((row, rowIndex) => {
      const newRow = { ...row };
      const value = row[phoneColumn];
      if (!value || value.trim() === '') return newRow;

      const result = normalizePhone(value, this.options.phoneFormat);

      if (result.normalized !== value) {
        const rule: RuleType = result.isValid ? 'phone_normalized' : 'phone_flagged_malformed';
        const reason = result.isValid
          ? `Phone normalized to ${this.options.phoneFormat} format`
          : `Malformed phone number detected: ${value}`;

        this.logChange(rowIndex + 1, phoneColumn, rule, value, result.normalized, reason);
        newRow[phoneColumn] = result.normalized;
      }
      return newRow;
    });
  }

  private normalizeNames(
    rows: CSVRow[],
    headers: string[]
  ): { rows: CSVRow[]; clusters: NameCluster[] } {
    const nameColumns = this.detectNameColumns(headers);

    if (nameColumns.length === 0) return { rows, clusters: [] };

    let allClusters: NameCluster[] = [];
    let currentRows = rows;

    for (const col of nameColumns) {
      const names = currentRows.map(r => r[col] || '');
      const clusters = findNameClusters(names, this.options.fuzzyNameThreshold);
      allClusters = [...allClusters, ...clusters];

      const resolutions = new Map<string, string>();
      for (const cluster of clusters) {
        if (cluster.variants.length > 1) {
          resolutions.set(cluster.canonical, cluster.canonical);
        }
      }

      const result = applyNameClusterResolution(currentRows, col, clusters, resolutions);
      currentRows = result.rows;

      for (const change of result.changes) {
        this.logChange(
          change.rowIndex + 1,
          col,
          'name_cluster_merged',
          change.original,
          change.resolved,
          `Name standardized to canonical form: ${change.resolved}`
        );
      }
    }

    currentRows = currentRows.map((row, rowIndex) => {
      const newRow = { ...row };
      for (const col of nameColumns) {
        const value = row[col];
        if (!value || value.trim() === '') continue;

        const normalized = normalizeName(value);
        if (normalized !== value) {
          this.logChange(
            rowIndex + 1,
            col,
            'name_standardized',
            value,
            normalized,
            'Name casing and spacing normalized'
          );
          newRow[col] = normalized;
        }
      }
      return newRow;
    });

    return { rows: currentRows, clusters: allClusters };
  }

  private detectNameColumns(headers: string[]): string[] {
    const nameKeywords = ['name', 'first', 'last', 'full', 'username', 'user', 'customer', 'client', 'contact'];
    return headers.filter(h =>
      nameKeywords.some(kw => h.toLowerCase().includes(kw))
    );
  }

  private removeDuplicates(rows: CSVRow[], headers: string[]): CSVRow[] {
    if (!this.options.removeDuplicates) return rows;

    const keyColumns = this.options.duplicateKeyColumns || headers;
    const seen = new Map<string, number>();
    const cleaned: CSVRow[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const key = keyColumns.map(col => (row[col] || '').trim().toLowerCase()).join('|');

      if (seen.has(key)) {
        const originalIndex = seen.get(key)!;
        this.logChange(
          i + 1,
          '_row_',
          'duplicate_removed_normalized',
          `Row ${i + 1} (duplicate of row ${originalIndex + 1})`,
          '',
          `Duplicate row detected based on columns: ${keyColumns.join(', ')}`
        );
      } else {
        seen.set(key, i);
        cleaned.push(row);
      }
    }

    return cleaned;
  }

  private logChange(
    rowNumber: number,
    columnName: string,
    ruleTriggered: RuleType,
    originalValue: string,
    cleanedValue: string,
    reason: string
  ): void {
    this.changeLog.push({
      rowNumber,
      columnName,
      ruleTriggered,
      originalValue,
      cleanedValue,
      reason,
      timestamp: new Date().toISOString(),
    });
  }

  private generateSummary(
    originalRowCount: number,
    cleanedRowCount: number,
    headers: string[]
  ): CleaningSummary {
    const changesByCategory: Record<RuleType, number> = {} as Record<RuleType, number>;

    for (const entry of this.changeLog) {
      changesByCategory[entry.ruleTriggered] = (changesByCategory[entry.ruleTriggered] || 0) + 1;
    }

    const blankRowsRemoved = changesByCategory.blank_row_removed || 0;
    const duplicatesRemoved =
      (changesByCategory.duplicate_removed_exact || 0) +
      (changesByCategory.duplicate_removed_normalized || 0);

    return {
      totalInputRows: originalRowCount,
      blankRowsRemoved,
      duplicatesRemoved,
      totalCellChanges: this.changeLog.length,
      changesByCategory,
      dateFormatUsed: this.options.dateFormat,
      phoneFormatUsed: this.options.phoneFormat,
      localeUsed: this.options.locale,
    };
  }

  private async persistJob(
    jobId: string,
    originalContent: string,
    cleanedContent: string,
    summary: CleaningSummary,
    nameClusters: NameCluster[]
  ): Promise<void> {
    await prisma.cleaningJob.update({
      where: { id: jobId },
      data: {
        originalContent,
        cleanedContent,
        changeReport: JSON.stringify(this.changeLog),
        summary: JSON.stringify(summary),
        status: 'COMPLETED',
      },
    });

    for (const entry of this.changeLog) {
      if (entry.ruleTriggered === 'ambiguous_date_resolved' || entry.ruleTriggered === 'name_cluster_merged') {
        await prisma.userResolution.create({
          data: {
            jobId,
            type: entry.ruleTriggered === 'ambiguous_date_resolved' ? 'AMBIGUOUS_DATE' : 'NAME_CLUSTER',
            originalValue: entry.originalValue,
            resolvedValue: entry.cleanedValue,
            rowIndex: entry.rowNumber,
            columnName: entry.columnName,
          },
        });
      }
    }
  }
}

export async function createCleaningJob(
  filename: string,
  content: string,
  options: Partial<CleaningOptions> = {}
): Promise<string> {
  const job = await prisma.cleaningJob.create({
    data: {
      originalFilename: filename,
      originalContent: content,
      cleanedContent: '',
      changeReport: '[]',
      summary: '{}',
      locale: options.locale || 'en-IN',
      dateFormat: (options.dateFormat as any) || 'YYYY_MM_DD',
      phoneFormat: (options.phoneFormat as any) || 'PLUS_91_SPACED',
      status: 'PROCESSING',
    },
  });
  return job.id;
}