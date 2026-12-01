import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { ParsedCSV, CSVRow } from '../types';

export function parseCSV(content: string): ParsedCSV {
  const records = parse(content, {
    columns: true,
    skip_empty_lines: false,
    trim: false,
    relax_quotes: true,
    relax_column_count: true,
    bom: true,
    skip_records_with_empty_values: false,
  }) as CSVRow[];

  if (records.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = Object.keys(records[0]);
  return { headers, rows: records };
}

export function generateCSV(headers: string[], rows: CSVRow[]): string {
  return stringify(rows, {
    header: true,
    columns: headers,
    quoted: true,
    quoted_empty: true,
    eof: true,
  });
}

export function detectDelimiter(content: string): string {
  const firstLine = content.split('\n')[0];
  const delimiters = [',', ';', '\t', '|'];
  let maxCount = 0;
  let detected = ',';

  for (const delim of delimiters) {
    const count = (firstLine.match(new RegExp(`\\${delim}`, 'g')) || []).length;
    if (count > maxCount) {
      maxCount = count;
      detected = delim;
    }
  }
  return detected;
}