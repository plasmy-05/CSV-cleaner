export interface CSVRow {
  [key: string]: string;
}

export interface ParsedCSV {
  headers: string[];
  rows: CSVRow[];
}

export interface ChangeLogEntry {
  rowNumber: number;
  columnName: string;
  ruleTriggered: RuleType;
  originalValue: string;
  cleanedValue: string;
  reason: string;
  timestamp: string;
}

export type RuleType =
  | 'blank_row_removed'
  | 'whitespace_trimmed'
  | 'internal_spaces_collapsed'
  | 'date_normalized'
  | 'ambiguous_date_resolved'
  | 'invalid_date_flagged'
  | 'phone_normalized'
  | 'phone_flagged_malformed'
  | 'name_standardized'
  | 'name_cluster_merged'
  | 'duplicate_removed_exact'
  | 'duplicate_removed_normalized'
  | 'case_normalized';

export interface CleaningSummary {
  totalInputRows: number;
  blankRowsRemoved: number;
  duplicatesRemoved: number;
  totalCellChanges: number;
  changesByCategory: Record<RuleType, number>;
  dateFormatUsed: string;
  phoneFormatUsed: string;
  localeUsed: string;
}

export interface CleanResult {
  cleanedCSV: string;
  changeLog: ChangeLogEntry[];
  summary: CleaningSummary;
  originalRowCount: number;
  cleanedRowCount: number;
  jobId?: string;
}

export interface CleaningOptions {
  locale: string;
  dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
  phoneFormat: '+91 XXXXX XXXXX' | '+91XXXXXXXXXX' | 'Indian Standard';
  removeBlankRows: boolean;
  trimWhitespace: boolean;
  collapseInternalSpaces: boolean;
  normalizeDates: boolean;
  normalizePhones: boolean;
  normalizeNames: boolean;
  removeDuplicates: boolean;
  duplicateKeyColumns?: string[];
  fuzzyNameThreshold: number;
}

export interface AmbiguousDateResolution {
  rowIndex: number;
  columnName: string;
  originalValue: string;
  assumedFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY';
  resolvedValue: string;
}

export interface NameCluster {
  canonical: string;
  variants: string[];
  rowIndices: number[];
}

export interface Job {
  id: string;
  originalFilename: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  summary: CleaningSummary;
}