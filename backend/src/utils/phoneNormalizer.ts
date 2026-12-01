import { PhoneNormalizationResult } from '../types';

const INDIAN_MOBILE_PATTERN = /^(\+91|91|0)?[6-9]\d{9}$/;
const INDIAN_LANDLINE_PATTERN = /^(\+91|91|0)?\d{2,4}[-\s]?\d{6,8}$/;

export function normalizePhone(
  value: string,
  format: '+91 XXXXX XXXXX' | '+91XXXXXXXXXX' | 'Indian Standard' = '+91 XXXXX XXXXX'
): PhoneNormalizationResult {
  const original = value.trim();
  if (!original) {
    return {
      original: value,
      normalized: '',
      isValid: false,
      format: 'empty',
    };
  }

  let cleaned = original.replace(/[\s\-\(\)\.]/g, '');

  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }

  const isMobile = /^[6-9]\d{9}$/.test(cleaned);
  const isLandline = /^\d{10,11}$/.test(cleaned) && !isMobile;

  if (!isMobile && !isLandline) {
    return {
      original: value,
      normalized: original,
      isValid: false,
      format: 'malformed',
    };
  }

  let normalized: string;
  switch (format) {
    case '+91 XXXXX XXXXX':
      if (isMobile) {
        normalized = `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
      } else {
        normalized = `+91 ${cleaned}`;
      }
      break;
    case '+91XXXXXXXXXX':
      normalized = `+91${cleaned}`;
      break;
    case 'Indian Standard':
    default:
      if (isMobile) {
        normalized = `+91-${cleaned.slice(0, 5)}-${cleaned.slice(5)}`;
      } else {
        normalized = `+91-${cleaned}`;
      }
      break;
  }

  return {
    original: value,
    normalized,
    isValid: true,
    format,
  };
}

export function detectPhoneColumn(headers: string[]): string | null {
  const phoneKeywords = ['phone', 'mobile', 'cell', 'telephone', 'contact', 'number', 'phno'];
  for (const header of headers) {
    const lower = header.toLowerCase();
    if (phoneKeywords.some(kw => lower.includes(kw))) {
      return header;
    }
  }
  return null;
}