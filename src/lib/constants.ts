import { analyzeWithFallback } from './fallbackAnalyzer';
import type { ScamAnalysisResult } from '../types/scam';

export interface SamplePreset {
  id: string;
  label: string;
  text: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'kyc',
    label: 'Fake Bank KYC SMS',
    text: 'Dear customer, your SBI account will be blocked today. Update KYC now: sbi-kyc-update.in. Ignore and your account is closed.',
  },
  {
    id: 'arrest',
    label: 'Digital Arrest Call',
    text: 'This is TRAI. A parcel linked to your Aadhaar has illegal items. Call +91 90000 11111 now or you will be arrested. Do not tell anyone, stay on video call.',
  },
  {
    id: 'upi',
    label: 'UPI Refund Scam',
    text: 'Your refund of Rs 4,999 is ready. Approve the request from refund-upi@okaxis and enter your UPI PIN to receive money.',
  },
];

export const SCAM_CATEGORIES: string[] = [
  'Bank KYC Phishing',
  'Fake TRAI / Digital Arrest',
  'UPI Collect Trap',
  'Fake Courier / Customs Parcel',
  'Fake Offer / Lottery Link',
  'OTP / PIN Theft',
  'Fake Job / Task Scam',
  'AI Voice / Deepfake Impersonation',
  'Other Suspicious Activity',
];

export async function analyzeScamInput(params: {
  text: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<ScamAnalysisResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: params.text,
        imageBase64: params.imageBase64,
        mimeType: params.mimeType,
      }),
      signal: controller.signal,
    });

    window.clearTimeout(timer);

    if (!response.ok) {
      return analyzeWithFallback(params.text, Boolean(params.imageBase64));
    }

    const data = (await response.json()) as ScamAnalysisResult;
    if (
      !data ||
      typeof data.riskScore !== 'number' ||
      typeof data.verdict !== 'string' ||
      typeof data.summary !== 'string'
    ) {
      return analyzeWithFallback(params.text, Boolean(params.imageBase64));
    }

    return data;
  } catch {
    window.clearTimeout(timer);
    return analyzeWithFallback(params.text, Boolean(params.imageBase64));
  }
}
