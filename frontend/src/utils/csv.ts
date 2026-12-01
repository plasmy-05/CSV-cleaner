import Papa from 'papaparse';
import { ParsedCSV, CSVRow } from '../types';

export function parseCSV(content: string): Promise<ParsedCSV> {
  return new Promise((resolve, reject) => {
    Papa.parse(content, {
      header: true,
      skipEmptyLines: false,
      dynamicTyping: false,
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        if (results.errors.length > 0) {
          console.warn('CSV parse warnings:', results.errors);
        }
        const headers = results.meta.fields || [];
        const rows = results.data as CSVRow[];
        resolve({ headers, rows });
      },
      error: (error: Error) => reject(error),
    });
  });
}

export function generateCSV(headers: string[], rows: CSVRow[]): string {
  return Papa.unparse({
    fields: headers,
    data: rows.map(row => headers.map(h => row[h] || '')),
  });
}

export function csvToArray(csv: string): string[][] {
  return Papa.parse(csv, { header: false }).data as string[][];
}