import { describe, expect, it } from 'vitest';
import { analyzeWithFallback } from '../lib/fallbackAnalyzer';

describe('fallbackAnalyzer', () => {
  it('flags Fake Bank KYC SMS as High Risk and extracts URL', () => {
    const result = analyzeWithFallback(
      'Dear customer, your SBI account will be blocked today. Update KYC now: sbi-kyc-update.in. Ignore and your account is closed.'
    );

    expect(result.verdict).toBe('High Risk');
    expect(result.riskScore).toBeGreaterThanOrEqual(65);
    expect(result.extractedIdentifier).toBe('sbi-kyc-update.in');
    expect(result.identifierType).toBe('url');
    expect(result.redFlags.length).toBeGreaterThan(0);
    expect(result.whatsappWarning.split('\n')).toHaveLength(3);
  });

  it('flags Digital Arrest Call as High Risk and extracts phone number', () => {
    const result = analyzeWithFallback(
      'This is TRAI. A parcel linked to your Aadhaar has illegal items. Call +91 90000 11111 now or you will be arrested. Do not tell anyone, stay on video call.'
    );

    expect(result.verdict).toBe('High Risk');
    expect(result.scamCategory).toContain('Digital Arrest');
    expect(result.extractedIdentifier).toContain('90000');
    expect(result.identifierType).toBe('phone');
  });

  it('flags UPI Refund Scam as High Risk and extracts UPI ID', () => {
    const result = analyzeWithFallback(
      'Your refund of Rs 4,999 is ready. Approve the request from refund-upi@okaxis and enter your UPI PIN to receive money.'
    );

    expect(result.verdict).toBe('High Risk');
    expect(result.extractedIdentifier).toBe('refund-upi@okaxis');
    expect(result.identifierType).toBe('upi');
    expect(result.redFlags.some((f) => f.label.includes('OTP') || f.label.includes('UPI'))).toBe(
      true
    );
  });

  it('returns Likely Safe with gentle verification reminder for benign messages', () => {
    const result = analyzeWithFallback('Hi Mom, I reached home safely. Let us talk tomorrow morning.');

    expect(result.verdict).toBe('Likely Safe');
    expect(result.riskScore).toBeLessThan(30);
    expect(result.nextStep.toLowerCase()).toMatch(/verify|double-check/);
    expect(result.summary.toLowerCase()).not.toContain('100% safe');
  });

  it('returns Suspicious fallback when only an unreadable screenshot is provided', () => {
    const result = analyzeWithFallback('', true);

    expect(result.verdict).toBe('Suspicious');
    expect(result.identifierType).toBe('none');
    expect(result.redFlags.length).toBeGreaterThan(0);
  });
});
