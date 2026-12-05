import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { analyzeWithFallback } from './src/lib/fallbackAnalyzer.ts';
import type { ScamAnalysisResult } from './src/types/scam.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const SYSTEM_INSTRUCTION = `You are a scam-detection assistant for Indian users. Know these patterns: digital arrest, fake TRAI/police/CBI calls, bank KYC phishing, UPI collect and refund traps, OTP and PIN requests, fake courier or customs fees, lottery or job offers, and AI voice-clone or deepfake impersonation. Explain in plain, calm language that a non-technical elderly person can understand. Never say something is 100% safe. If no scam signals exist, return "Likely Safe" with a gentle reminder to still verify.
Output rules:
- riskScore must be an integer 0 to 100.
- verdict must be exactly one of: "High Risk", "Suspicious", "Likely Safe".
- extractedIdentifier: extract the main phone number, UPI ID, or URL found in the text or screenshot; empty string "" if none.
- identifierType: "phone", "upi", "url", or "none".
- summary: max 2 calm, plain-language sentences.
- whatsappWarning: exactly 3 short lines separated by newlines (\\n), simple language that can be forwarded to parents.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    riskScore: { type: Type.INTEGER },
    verdict: { type: Type.STRING },
    scamCategory: { type: Type.STRING },
    extractedIdentifier: { type: Type.STRING },
    identifierType: { type: Type.STRING },
    redFlags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          severity: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['label', 'severity', 'explanation'],
      },
    },
    nextStep: { type: Type.STRING },
    summary: { type: Type.STRING },
    whatsappWarning: { type: Type.STRING },
  },
  required: [
    'riskScore',
    'verdict',
    'scamCategory',
    'extractedIdentifier',
    'identifierType',
    'redFlags',
    'nextStep',
    'summary',
    'whatsappWarning',
  ],
};

function normalizeWhatsappLines(raw: string): string {
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 3) {
    return lines.join('\n');
  }
  if (lines.length > 3) {
    return lines.slice(0, 3).join('\n');
  }
  const defaults = [
    'Never share an OTP, bank password, or UPI PIN with anyone.',
    'Verify directly with your official bank app or call 1930 if unsure.',
  ];
  while (lines.length < 3) {
    lines.push(defaults[lines.length - 1] ?? defaults[0]);
  }
  return lines.slice(0, 3).join('\n');
}

export function sanitizeAnalysisResult(
  raw: unknown,
  fallbackText: string,
  hasImage: boolean
): ScamAnalysisResult {
  if (!raw || typeof raw !== 'object') {
    return analyzeWithFallback(fallbackText, hasImage);
  }

  const obj = raw as Record<string, unknown>;
  const riskScoreNum = Number(obj.riskScore);
  const verdict =
    obj.verdict === 'High Risk' ||
    obj.verdict === 'Suspicious' ||
    obj.verdict === 'Likely Safe'
      ? obj.verdict
      : null;

  if (!Number.isFinite(riskScoreNum) || !verdict || typeof obj.summary !== 'string') {
    return analyzeWithFallback(fallbackText, hasImage);
  }

  const identifierType =
    obj.identifierType === 'phone' ||
    obj.identifierType === 'upi' ||
    obj.identifierType === 'url' ||
    obj.identifierType === 'none'
      ? obj.identifierType
      : 'none';

  const redFlags = Array.isArray(obj.redFlags)
    ? obj.redFlags
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          label:
            typeof item.label === 'string' && item.label.trim()
              ? item.label.trim()
              : 'Warning Sign',
          severity: (item.severity === 'high' ||
          item.severity === 'medium' ||
          item.severity === 'low'
            ? item.severity
            : 'medium') as 'high' | 'medium' | 'low',
          explanation:
            typeof item.explanation === 'string' && item.explanation.trim()
              ? item.explanation.trim()
              : 'Verify this detail through an official channel before acting.',
        }))
    : [];

  const whatsappRaw =
    typeof obj.whatsappWarning === 'string' && obj.whatsappWarning.trim()
      ? obj.whatsappWarning.trim()
      : 'Careful: Please verify this message before clicking links or paying.\nNever share an OTP or UPI PIN with anyone.\nCall 1930 immediately if you suspect fraud.';

  return {
    riskScore: Math.max(0, Math.min(100, Math.round(riskScoreNum))),
    verdict,
    scamCategory:
      typeof obj.scamCategory === 'string' && obj.scamCategory.trim()
        ? obj.scamCategory.trim()
        : 'Suspicious Activity',
    extractedIdentifier:
      typeof obj.extractedIdentifier === 'string' ? obj.extractedIdentifier.trim() : '',
    identifierType,
    redFlags,
    nextStep:
      typeof obj.nextStep === 'string' && obj.nextStep.trim()
        ? obj.nextStep.trim()
        : 'Pause and confirm through an official bank or service app before responding.',
    summary: obj.summary.trim(),
    whatsappWarning: normalizeWhatsappLines(whatsappRaw),
  };
}

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '8mb' }));

  app.get('/api/ai-status', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const active = Boolean(apiKey && apiKey.trim() && apiKey !== 'MY_GEMINI_API_KEY');
    res.json({
      ok: true,
      active,
      mode: active ? 'gemini' : 'fallback',
      model: 'gemini-2.5-flash',
    });
  });

  app.post('/api/analyze', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const text = typeof body.text === 'string' ? body.text.slice(0, 8000).trim() : '';
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';

    const hasValidImage =
      Boolean(imageBase64) &&
      ALLOWED_MIME_TYPES.has(mimeType) &&
      imageBase64.length <= 7_000_000;

    if (!text && !hasValidImage) {
      res.status(400).json({
        error: 'Please enter a message, number, link, or upload a screenshot.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.json(analyzeWithFallback(text, hasValidImage));
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (hasValidImage) {
        parts.push({
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        });
      }
      parts.push({
        text: text
          ? `Analyse this message, number, UPI ID, or link for scams in India:\n\n${text}`
          : 'Analyse the uploaded screenshot carefully for any Indian scam patterns, links, phone numbers, or UPI IDs.',
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 14000);

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
          abortSignal: controller.signal,
        },
      });
      clearTimeout(timeoutId);

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.json(analyzeWithFallback(text, hasValidImage));
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(sanitizeAnalysisResult(parsed, text, hasValidImage));
    } catch {
      res.json(analyzeWithFallback(text, hasValidImage));
    }
  });

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.too.large') {
      res.status(413).json({ error: 'Uploaded data is too large. Please keep screenshots under 5 MB.' });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamBrake server running on http://0.0.0.0:${PORT}`);
  });
}

const isDirectEntry =
  Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectEntry && process.env.NODE_ENV !== 'test') {
  void startServer();
}
