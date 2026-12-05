import { normalizeIdentifier } from './scamStore';

export type ValidationMode = 'auto' | 'phone' | 'upi' | 'url';

export interface IdentifierValidationResult {
  valid: boolean;
  detectedType?: 'phone' | 'upi' | 'url';
  normalized?: string;
  error?: string;
}

const PHONE_CHAR_REGEX = /^[+\d\s()-]+$/;
const INDIAN_PHONE_DIGITS_REGEX = /^[6-9]\d{9}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,20}$/;
const DOMAIN_REGEX =
  /^(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}(?:[/?#][^\s]*)?$/;

export function validatePhoneNumber(raw: string): IdentifierValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter a phone number (e.g. +91 90000 11111).',
    };
  }

  if (!PHONE_CHAR_REGEX.test(trimmed)) {
    return {
      valid: false,
      error:
        'Invalid input: phone number can only contain digits, spaces, dashes, or +91.',
    };
  }

  let digitsOnly = trimmed.replace(/[\s()-]/g, '');
  if (digitsOnly.startsWith('+')) {
    if (!digitsOnly.startsWith('+91')) {
      return {
        valid: false,
        error:
          'Invalid input: enter a valid 10-digit Indian phone number (e.g. +91 90000 11111).',
      };
    }
    digitsOnly = digitsOnly.slice(3);
  } else {
    digitsOnly = digitsOnly.replace(/^0+/, '');
    if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
      digitsOnly = digitsOnly.slice(2);
    }
  }

  if (!INDIAN_PHONE_DIGITS_REGEX.test(digitsOnly)) {
    return {
      valid: false,
      error:
        'Invalid input: enter a valid 10-digit Indian phone number starting with 6–9.',
    };
  }

  return {
    valid: true,
    detectedType: 'phone',
    normalized: normalizeIdentifier(trimmed, 'phone'),
  };
}

export function validateUpiId(raw: string): IdentifierValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter a UPI ID (e.g. refund-upi@okaxis).',
    };
  }

  if (/\s/.test(trimmed) || !UPI_REGEX.test(trimmed)) {
    return {
      valid: false,
      error:
        'Invalid input: enter a valid UPI ID such as name@okaxis or user@ybl.',
    };
  }

  return {
    valid: true,
    detectedType: 'upi',
    normalized: normalizeIdentifier(trimmed, 'upi'),
  };
}

export function validateUrl(raw: string): IdentifierValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter a website link (e.g. sbi-kyc-update.in).',
    };
  }

  if (/\s/.test(trimmed) || trimmed.includes('@') || !DOMAIN_REGEX.test(trimmed)) {
    return {
      valid: false,
      error:
        'Invalid input: enter a valid website link such as sbi-kyc-update.in.',
    };
  }

  return {
    valid: true,
    detectedType: 'url',
    normalized: normalizeIdentifier(trimmed, 'url'),
  };
}

export function validateIdentifier(
  raw: string,
  mode: ValidationMode = 'auto'
): IdentifierValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    const label =
      mode === 'phone'
        ? 'phone number'
        : mode === 'upi'
          ? 'UPI ID'
          : mode === 'url'
            ? 'website link'
            : 'phone number, UPI ID, or website link';
    return {
      valid: false,
      error: `Please enter a ${label}.`,
    };
  }

  if (mode === 'phone') return validatePhoneNumber(trimmed);
  if (mode === 'upi') return validateUpiId(trimmed);
  if (mode === 'url') return validateUrl(trimmed);

  // Auto mode: detect and enforce strict validity for the matching category
  if (trimmed.includes('@')) {
    return validateUpiId(trimmed);
  }
  if (
    /^https?:\/\//i.test(trimmed) ||
    /^www\./i.test(trimmed) ||
    trimmed.includes('.')
  ) {
    return validateUrl(trimmed);
  }
  if (PHONE_CHAR_REGEX.test(trimmed)) {
    return validatePhoneNumber(trimmed);
  }

  return {
    valid: false,
    error:
      'Invalid input: enter a valid 10-digit phone number, UPI ID (name@bank), or website link.',
  };
}

export function validateScanMessage(
  raw: string,
  hasImage = false
): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    if (hasImage) return { valid: true };
    return {
      valid: false,
      error: 'Please paste a message, phone number, UPI ID, or link first.',
    };
  }

  // Only punctuation/symbols
  if (!/[a-zA-Z0-9]/.test(trimmed)) {
    return {
      valid: false,
      error: 'Invalid input: please enter a readable message, phone number, UPI ID, or link.',
    };
  }

  // If user typed a standalone phone-like string (no letters)
  if (PHONE_CHAR_REGEX.test(trimmed) && !/[a-zA-Z]/.test(trimmed)) {
    const phoneCheck = validatePhoneNumber(trimmed);
    if (!phoneCheck.valid) {
      return {
        valid: false,
        error:
          'Invalid input: enter a valid 10-digit Indian phone number (e.g. +91 90000 11111) or paste the full message.',
      };
    }
    return { valid: true };
  }

  // Single short word with no spaces that isn't a valid UPI or URL
  if (!/\s/.test(trimmed) && !trimmed.includes('@') && !trimmed.includes('.') && trimmed.length < 4) {
    return {
      valid: false,
      error:
        'Invalid input: enter a valid 10-digit phone number, UPI ID, website link, or full message.',
    };
  }

  return { valid: true };
}
