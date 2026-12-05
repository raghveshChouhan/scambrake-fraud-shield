// @vitest-environment node
import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApiApp, sanitizeAnalysisResult } from '../../server';

describe('Express API server', () => {
  let server: http.Server;
  let baseUrl = '';
  const originalKey = process.env.GEMINI_API_KEY;

  beforeAll(async () => {
    process.env.GEMINI_API_KEY = '';
    const app = createApiApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    process.env.GEMINI_API_KEY = originalKey;
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('sets security headers, disables x-powered-by, and never leaks secrets in /api/ai-status', async () => {
    const res = await fetch(`${baseUrl}/api/ai-status`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-powered-by')).toBeNull();
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');

    const body = await res.json();
    expect(body).toEqual({
      ok: true,
      active: false,
      mode: 'fallback',
      model: 'gemini-2.5-flash',
    });
  });

  it('rejects empty /api/analyze requests with 400', async () => {
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects malformed JSON bodies cleanly with 400', async () => {
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad-json',
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Invalid JSON request body.');
  });

  it('returns structured scam analysis JSON for suspicious input', async () => {
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Dear customer, your SBI account will be blocked today. Update KYC now: sbi-kyc-update.in.',
      }),
    });
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.verdict).toBe('High Risk');
    expect(data.extractedIdentifier).toBe('sbi-kyc-update.in');
    expect(data.identifierType).toBe('url');
    expect(Array.isArray(data.redFlags)).toBe(true);
    expect(data.whatsappWarning.split('\n')).toHaveLength(3);
  });

  it('sanitizes malformed model output and normalizes WhatsApp warning to 3 lines', () => {
    const cleaned = sanitizeAnalysisResult(
      {
        riskScore: 140,
        verdict: 'Suspicious',
        scamCategory: 'UPI Collect Trap',
        extractedIdentifier: '  test@okaxis ',
        identifierType: 'upi',
        redFlags: [{ label: 'Urgency', severity: 'high', explanation: 'Act fast' }],
        nextStep: 'Verify before paying.',
        summary: 'Looks suspicious.',
        whatsappWarning: 'Line 1\nLine 2\nLine 3\nLine 4',
      },
      '',
      false
    );

    expect(cleaned.riskScore).toBe(100);
    expect(cleaned.extractedIdentifier).toBe('test@okaxis');
    expect(cleaned.whatsappWarning.split('\n')).toHaveLength(3);

    const fallbacked = sanitizeAnalysisResult(null, 'Share OTP immediately', false);
    expect(fallbacked.verdict).toBe('High Risk');
  });
});
