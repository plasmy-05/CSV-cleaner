import { useState, useCallback } from 'react';
import { CleanResult, CleaningOptions, ChangeLogEntry } from '../types';
import { cleanCSV, cleanCSVJson, exportJob, downloadBlob } from '../utils/api';
import toast from 'react-hot-toast';

interface UseCleaningReturn {
  cleanFile: (file: File, options: Partial<CleaningOptions>) => Promise<CleanResult | null>;
  cleanJson: (csvContent: string, options: Partial<CleaningOptions>) => Promise<CleanResult | null>;
  exportCleaned: (jobId: string) => Promise<void>;
  exportChangeReportCsv: (jobId: string) => Promise<void>;
  exportChangeReportJson: (jobId: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function useCleaning(): UseCleaningReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanFile = useCallback(async (file: File, options: Partial<CleaningOptions>) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await cleanCSV(file, options);
      toast.success(`Cleaned ${result.cleanedRowCount} rows (${result.summary.totalCellChanges} changes)`);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to clean CSV';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const cleanJson = useCallback(async (csvContent: string, options: Partial<CleaningOptions>) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await cleanCSVJson(csvContent, options);
      toast.success(`Cleaned ${result.cleanedRowCount} rows (${result.summary.totalCellChanges} changes)`);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to clean CSV';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const exportCleaned = useCallback(async (jobId: string) => {
    try {
      const blob = await exportJob(jobId, 'cleaned-csv');
      downloadBlob(blob, `cleaned-${jobId}.csv`);
      toast.success('Cleaned CSV downloaded');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to export';
      toast.error(message);
    }
  }, []);

  const exportChangeReportCsv = useCallback(async (jobId: string) => {
    try {
      const blob = await exportJob(jobId, 'change-report-csv');
      downloadBlob(blob, `change-report-${jobId}.csv`);
      toast.success('Change report (CSV) downloaded');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to export';
      toast.error(message);
    }
  }, []);

  const exportChangeReportJson = useCallback(async (jobId: string) => {
    try {
      const blob = await exportJob(jobId, 'change-report-json');
      downloadBlob(blob, `change-report-${jobId}.json`);
      toast.success('Change report (JSON) downloaded');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to export';
      toast.error(message);
    }
  }, []);

  return {
    cleanFile,
    cleanJson,
    exportCleaned,
    exportChangeReportCsv,
    exportChangeReportJson,
    isLoading,
    error,
  };
}

export function useChangeLogFilter(changeLog: ChangeLogEntry[]) {
  const [filter, setFilter] = useState<{
    ruleTypes: string[];
    columns: string[];
    search: string;
  }>({
    ruleTypes: [],
    columns: [],
    search: '',
  });

  const filteredLog = changeLog.filter(entry => {
    if (filter.ruleTypes.length > 0 && !filter.ruleTypes.includes(entry.ruleTriggered)) {
      return false;
    }
    if (filter.columns.length > 0 && !filter.columns.includes(entry.columnName)) {
      return false;
    }
    if (filter.search) {
      const searchLower = filter.search.toLowerCase();
      if (
        !entry.originalValue.toLowerCase().includes(searchLower) &&
        !entry.cleanedValue.toLowerCase().includes(searchLower) &&
        !entry.reason.toLowerCase().includes(searchLower) &&
        !entry.columnName.toLowerCase().includes(searchLower)
      ) {
        return false;
      }
    }
    return true;
  });

  const availableRuleTypes = [...new Set(changeLog.map(e => e.ruleTriggered))];
  const availableColumns = [...new Set(changeLog.map(e => e.columnName))];

  return {
    filter,
    setFilter,
    filteredLog,
    availableRuleTypes,
    availableColumns,
  };
}