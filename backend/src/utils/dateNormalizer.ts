import { parse, format, isValid } from 'date-fns';
import { enIN } from 'date-fns/locale';

const DATE_FORMATS = [
  'yyyy-MM-dd',
  'dd-MM-yyyy',
  'MM/dd/yyyy',
  'dd/MM/yyyy',
  'MMM d, yyyy',
  'd MMM yyyy',
  'MMMM d, yyyy',
  'd MMMM yyyy',
  'yyyy/MM/dd',
  'dd.MM.yyyy',
  'MM.dd.yyyy',
];

const AMBIGUOUS_PATTERN = /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/;

export interface DateNormalizationResult {
  normalized: string;
  original: string;
  isAmbiguous: boolean;
  assumedFormat?: 'DD/MM/YYYY' | 'MM/DD/YYYY';
  isValid: boolean;
  formatUsed: string;
}

export function normalizeDate(
  value: string,
  locale: string = 'en-IN',
  defaultFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' = 'DD/MM/YYYY'
): DateNormalizationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      normalized: '',
      original: value,
      isAmbiguous: false,
      isValid: false,
      formatUsed: 'empty',
    };
  }

  const ambiguousMatch = trimmed.match(AMBIGUOUS_PATTERN);
  if (ambiguousMatch) {
    const [, part1, part2, year] = ambiguousMatch;
    const num1 = parseInt(part1, 10);
    const num2 = parseInt(part2, 10);

    if (num1 <= 12 && num2 <= 12 && num1 > 0 && num2 > 0) {
      const assumedDayFirst = defaultFormat === 'DD/MM/YYYY';
      const day = assumedDayFirst ? num1 : num2;
      const month = assumedDayFirst ? num2 : num1;

      const testDate = new Date(parseInt(year, 10), month - 1, day);
      if (isValid(testDate)) {
        const formatted = format(testDate, 'yyyy-MM-dd');
        return {
          normalized: formatted,
          original: value,
          isAmbiguous: true,
          assumedFormat: assumedDayFirst ? 'DD/MM/YYYY' : 'MM/DD/YYYY',
          isValid: true,
          formatUsed: assumedDayFirst ? 'DD/MM/YYYY (assumed)' : 'MM/DD/YYYY (assumed)',
        };
      }
    }
  }

  for (const fmt of DATE_FORMATS) {
    try {
      const parsed = parse(trimmed, fmt, new Date(), { locale: enIN });
      if (isValid(parsed)) {
        const formatted = format(parsed, 'yyyy-MM-dd');
        const isAmbiguousCheck = fmt === 'dd/MM/yyyy' || fmt === 'MM/dd/yyyy';
        return {
          normalized: formatted,
          original: value,
          isAmbiguous: isAmbiguousCheck && isAmbiguous(trimmed, fmt),
          isValid: true,
          formatUsed: fmt,
        };
      }
    } catch {
      continue;
    }
  }

  return {
    normalized: value,
    original: value,
    isAmbiguous: false,
    isValid: false,
    formatUsed: 'unrecognized',
  };
}

function isAmbiguous(value: string, format: string): boolean {
  const match = value.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if (!match) return false;
  const [, part1, part2] = match;
  const num1 = parseInt(part1, 10);
  const num2 = parseInt(part2, 10);
  return num1 <= 12 && num2 <= 12 && num1 > 0 && num2 > 0;
}

export function formatDateForOutput(dateStr: string, outputFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY'): string {
  const parsed = parse(dateStr, 'yyyy-MM-dd', new Date());
  if (!isValid(parsed)) return dateStr;

  switch (outputFormat) {
    case 'DD/MM/YYYY':
      return format(parsed, 'dd/MM/yyyy');
    case 'MM/DD/YYYY':
      return format(parsed, 'MM/dd/yyyy');
    default:
      return format(parsed, 'yyyy-MM-dd');
  }
}