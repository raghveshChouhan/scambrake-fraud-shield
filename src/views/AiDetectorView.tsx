import { ImagePlus, ScanSearch, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { ResultCard } from '../components/ResultCard';
import { ResultSkeleton } from '../components/ResultSkeleton';
import { analyzeScamInput, SAMPLE_PRESETS } from '../lib/constants';
import { validateScanMessage } from '../lib/validation';
import type { ScamAnalysisResult } from '../types/scam';

interface AiDetectorViewProps {
  initialText?: string;
  onNotify: (message: string) => void;
}

export function AiDetectorView({ initialText = '', onNotify }: AiDetectorViewProps) {
  const [text, setText] = useState(initialText);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [scanRunId, setScanRunId] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a PNG, JPG, or WebP screenshot image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Screenshot is too large. Please upload an image under 5 MB.');
      return;
    }

    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = dataUrl.indexOf(',');
      if (commaIndex === -1) return;
      setImagePreview(dataUrl);
      setImageBase64(dataUrl.slice(commaIndex + 1));
      setImageMimeType(file.type || 'image/png');
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(undefined);
    setImageMimeType(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const runAnalysis = async (customText?: string) => {
    const textValue = (customText ?? text).trim();
    const check = validateScanMessage(textValue, Boolean(imageBase64));
    if (!check.valid) {
      setErrorMsg(check.error ?? 'Invalid input.');
      return;
    }

    setErrorMsg(null);
    setIsScanning(true);
    setResult(null);

    const analysis = await analyzeScamInput({
      text: textValue,
      imageBase64,
      mimeType: imageMimeType,
    });

    setResult(analysis);
    setScanRunId((prev) => prev + 1);
    setIsScanning(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis();
  };

  const handleSampleClick = (sampleText: string) => {
    setText(sampleText);
    void runAnalysis(sampleText);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          AI Scam Detector
        </h1>
        <p className="text-base text-slate-600">
          Paste any suspicious message or upload a screenshot of an SMS, WhatsApp chat, or UPI
          request for an instant plain-language check.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5"
      >
        <div>
          <label
            htmlFor="detector-textarea"
            className="block text-sm font-semibold text-slate-800 mb-2"
          >
            Paste suspicious message, number, UPI ID, or link
          </label>
          <textarea
            id="detector-textarea"
            rows={4}
            value={text}
            aria-invalid={Boolean(errorMsg)}
            aria-describedby={errorMsg ? 'detector-form-error' : undefined}
            onChange={(e) => {
              setText(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Example: Dear customer, your SBI account will be blocked today..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        {/* Screenshot Upload */}
        <div className="space-y-2">
          <label htmlFor="detector-screenshot-input" className="block text-sm font-semibold text-slate-800">
            Or upload a screenshot (optional)
          </label>
          {!imagePreview ? (
            <label
              htmlFor="detector-screenshot-input"
              className="flex flex-col sm:flex-row items-center justify-center gap-3 min-h-[84px] px-4 py-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 hover:bg-blue-50/40 hover:border-blue-300 cursor-pointer transition-colors text-center"
            >
              <ImagePlus className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <span className="text-sm font-medium text-slate-700">
                Tap to upload a screenshot (PNG, JPG, WebP up to 5 MB)
              </span>
              <input
                ref={fileInputRef}
                id="detector-screenshot-input"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
          ) : (
            <div className="relative rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center gap-4">
              <img
                src={imagePreview}
                alt="Uploaded screenshot preview"
                className="w-24 h-24 object-contain rounded-lg bg-white border border-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900">Screenshot ready to scan</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Your image is only used for this scan and is never stored.
                </p>
              </div>
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove uploaded screenshot"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-red-700 hover:border-red-200 transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {errorMsg && (
          <p id="detector-form-error" role="alert" className="text-sm font-medium text-red-700">
            {errorMsg}
          </p>
        )}

        {/* Presets + Scan Button */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-600">Try a sample scam:</span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSampleClick(preset.text)}
                  disabled={isScanning}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 text-slate-700 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isScanning}
            className="min-h-[48px] px-7 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <ScanSearch className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{isScanning ? 'Scanning...' : 'Analyse Now'}</span>
          </button>
        </div>
      </form>

      {isScanning && <ResultSkeleton />}
      {!isScanning && result && <ResultCard key={scanRunId} result={result} onNotify={onNotify} />}
    </div>
  );
}
