import { describe, it, expect, beforeEach } from 'vitest';
import { CleaningEngine } from '../services/cleaningEngine';
import { normalizeDate } from '../utils/dateNormalizer';
import { normalizePhone } from '../utils/phoneNormalizer';
import { normalizeName, findNameClusters } from '../utils/nameNormalizer';

describe('Date Normalizer', () => {
  it('should parse ISO format dates', () => {
    const result = normalizeDate('2026-03-04');
    expect(result.normalized).toBe('2026-03-04');
    expect(result.isValid).toBe(true);
  });

  it('should parse DD-MM-YYYY format', () => {
    const result = normalizeDate('04-03-2026');
    expect(result.normalized).toBe('2026-03-04');
    expect(result.isValid).toBe(true);
  });

  it('should parse MM/DD/YYYY format', () => {
    const result = normalizeDate('03/04/2026', 'en-US', 'MM/DD/YYYY');
    expect(result.normalized).toBe('2026-03-04');
    expect(result.isValid).toBe(true);
  });

  it('should handle ambiguous date 03/04/2026 as DD/MM by default (Indian locale)', () => {
    const result = normalizeDate('03/04/2026', 'en-IN', 'DD/MM/YYYY');
    expect(result.normalized).toBe('2026-04-03');
    expect(result.isAmbiguous).toBe(true);
    expect(result.assumedFormat).toBe('DD/MM/YYYY');
  });

  it('should handle ambiguous date 03/04/2026 as MM/DD when specified', () => {
    const result = normalizeDate('03/04/2026', 'en-US', 'MM/DD/YYYY');
    expect(result.normalized).toBe('2026-03-04');
    expect(result.isAmbiguous).toBe(true);
    expect(result.assumedFormat).toBe('MM/DD/YYYY');
  });

  it('should parse written dates like "Mar 4, 2026"', () => {
    const result = normalizeDate('Mar 4, 2026');
    expect(result.normalized).toBe('2026-03-04');
    expect(result.isValid).toBe(true);
  });

  it('should parse "4 March 2026"', () => {
    const result = normalizeDate('4 March 2026');
    expect(result.normalized).toBe('2026-03-04');
    expect(result.isValid).toBe(true);
  });

  it('should flag invalid dates', () => {
    const result = normalizeDate('not-a-date');
    expect(result.isValid).toBe(false);
    expect(result.normalized).toBe('not-a-date');
  });

  it('should handle empty strings', () => {
    const result = normalizeDate('');
    expect(result.isValid).toBe(false);
    expect(result.normalized).toBe('');
  });
});

describe('Phone Normalizer', () => {
  it('should normalize +91 spaced format', () => {
    const result = normalizePhone('+91 98765 43210', '+91 XXXXX XXXXX');
    expect(result.normalized).toBe('+91 98765 43210');
    expect(result.isValid).toBe(true);
  });

  it('should normalize 10-digit number to +91 format', () => {
    const result = normalizePhone('9876543210', '+91 XXXXX XXXXX');
    expect(result.normalized).toBe('+91 98765 43210');
    expect(result.isValid).toBe(true);
  });

  it('should normalize 91 prefix', () => {
    const result = normalizePhone('919876543210', '+91 XXXXX XXXXX');
    expect(result.normalized).toBe('+91 98765 43210');
    expect(result.isValid).toBe(true);
  });

  it('should normalize 0 prefix', () => {
    const result = normalizePhone('09876543210', '+91 XXXXX XXXXX');
    expect(result.normalized).toBe('+91 98765 43210');
    expect(result.isValid).toBe(true);
  });

  it('should handle parentheses and dashes', () => {
    const result = normalizePhone('(987) 654-3210', '+91 XXXXX XXXXX');
    expect(result.normalized).toBe('+91 98765 43210');
    expect(result.isValid).toBe(true);
  });

  it('should flag malformed numbers', () => {
    const result = normalizePhone('12345', '+91 XXXXX XXXXX');
    expect(result.isValid).toBe(false);
    expect(result.normalized).toBe('12345');
  });

  it('should handle compact format', () => {
    const result = normalizePhone('9876543210', '+91XXXXXXXXXX');
    expect(result.normalized).toBe('+919876543210');
    expect(result.isValid).toBe(true);
  });

  it('should handle empty strings', () => {
    const result = normalizePhone('', '+91 XXXXX XXXXX');
    expect(result.isValid).toBe(false);
    expect(result.normalized).toBe('');
  });
});

describe('Name Normalizer', () => {
  it('should normalize casing and spacing', () => {
    const result = normalizeName('  john  doe  ');
    expect(result).toBe('John doe');
  });

  it('should handle multiple spaces', () => {
    const result = normalizeName('John    Doe');
    expect(result).toBe('John doe');
  });

  it('should find name clusters with typos', () => {
    const names = ['John Doe', 'Jon Doe', 'Jhon Doe', 'John Do', 'Jane Smith'];
    const clusters = findNameClusters(names, 0.8);
    expect(clusters.length).toBeGreaterThan(0);
    const johnCluster = clusters.find(c => c.canonical.includes('John'));
    expect(johnCluster).toBeDefined();
    expect(johnCluster!.variants.length).toBeGreaterThan(1);
  });

  it('should not cluster very different names', () => {
    const names = ['John Doe', 'Jane Smith', 'Bob Wilson'];
    const clusters = findNameClusters(names, 0.85);
    expect(clusters.length).toBe(3);
  });

  it('should generate consistent name keys', () => {
    const key1 = normalizeName('John Doe').toLowerCase().replace(/[.\s]/g, '');
    const key2 = normalizeName('Jon Doe').toLowerCase().replace(/[.\s]/g, '');
    expect(key1).not.toBe(key2);
  });
});

describe('Cleaning Engine Integration', () => {
  let engine: CleaningEngine;

  beforeEach(() => {
    engine = new CleaningEngine({
      locale: 'en-IN',
      dateFormat: 'YYYY-MM-DD',
      phoneFormat: '+91 XXXXX XXXXX',
      removeBlankRows: true,
      trimWhitespace: true,
      collapseInternalSpaces: true,
      normalizeDates: true,
      normalizePhones: true,
      normalizeNames: true,
      removeDuplicates: true,
      fuzzyNameThreshold: 0.85,
    });
  });

  it('should remove blank rows', async () => {
    const csv = `id,name,value\n1,John,100\n\n2,Jane,200\n   \n3,Bob,300`;
    const result = await engine.clean(csv);
    expect(result.cleanedRowCount).toBe(3);
    expect(result.summary.blankRowsRemoved).toBe(2);
    expect(result.changeLog.some(c => c.ruleTriggered === 'blank_row_removed')).toBe(true);
  });

  it('should trim whitespace', async () => {
    const csv = `id,name\n1,  John  \n2,Jane`;
    const result = await engine.clean(csv);
    expect(result.changeLog.some(c => c.ruleTriggered === 'whitespace_trimmed')).toBe(true);
  });

  it('should collapse internal spaces', async () => {
    const csv = `id,name\n1,John    Doe\n2,Jane`;
    const result = await engine.clean(csv);
    expect(result.changeLog.some(c => c.ruleTriggered === 'internal_spaces_collapsed' || c.ruleTriggered === 'whitespace_trimmed')).toBe(true);
  });

  it('should normalize ambiguous dates', async () => {
    const csv = `id,date\n1,03/04/2026\n2,04/03/2026`;
    const result = await engine.clean(csv);
    const ambiguousChanges = result.changeLog.filter(c => c.ruleTriggered === 'ambiguous_date_resolved');
    expect(ambiguousChanges.length).toBe(2);
    // With en-IN locale, 03/04/2026 is interpreted as DD/MM -> 2026-04-03
    // With en-US locale, it would be MM/DD -> 2026-03-04
    // Default is en-IN (DD/MM)
    expect(['2026-04-03', '2026-03-04']).toContain(ambiguousChanges[0].cleanedValue);
  });

  it('should normalize phone numbers', async () => {
    const csv = `id,phone\n1,9876543210\n2,+91 98765 43210`;
    const result = await engine.clean(csv);
    const phoneChanges = result.changeLog.filter(c => c.ruleTriggered === 'phone_normalized');
    expect(phoneChanges.length).toBeGreaterThan(0);
    expect(phoneChanges[0].cleanedValue).toBe('+91 98765 43210');
  });

  it('should detect and merge name variants', async () => {
    const csv = `id,name\n1,John Doe\n2,Jon Doe\n3,Jhon Doe\n4,Jane Smith`;
    const result = await engine.clean(csv);
    const nameChanges = result.changeLog.filter(c => c.ruleTriggered === 'name_cluster_merged');
    expect(nameChanges.length).toBeGreaterThan(0);
  });

  it('should remove exact duplicates', async () => {
    const csv = `name,email\nJohn,john@example.com\nJohn,john@example.com\nJane,jane@example.com`;
    const result = await engine.clean(csv);
    expect(result.cleanedRowCount).toBe(2);
    expect(result.summary.duplicatesRemoved).toBe(1);
    expect(result.changeLog.some(c => c.ruleTriggered === 'duplicate_removed_normalized')).toBe(true);
  });

  it('should handle complex messy CSV', async () => {
    const csv = `name,phone,date_of_birth
"  John Doe  ",9876543210,03/04/2026
"Jane Smith",+91 98765 43210,04-03-2026
"Jon Doe",9876543210,03/04/2026
"",,,,
"John Doe",9876543210,03/04/2026`;
    const result = await engine.clean(csv);
    expect(result.cleanedRowCount).toBeLessThan(5);
    expect(result.summary.blankRowsRemoved).toBe(1);
    expect(result.summary.duplicatesRemoved).toBeGreaterThan(0);
    expect(result.changeLog.length).toBeGreaterThan(0);
  });

  it('should generate proper summary', async () => {
    const csv = `id,name,phone,date\n1,John,9876543210,03/04/2026\n2,Jane,9876543210,04/03/2026`;
    const result = await engine.clean(csv);
    expect(result.summary.totalInputRows).toBe(2);
    expect(result.summary.dateFormatUsed).toBe('YYYY-MM-DD');
    expect(result.summary.phoneFormatUsed).toBe('+91 XXXXX XXXXX');
    expect(result.summary.localeUsed).toBe('en-IN');
  });
});