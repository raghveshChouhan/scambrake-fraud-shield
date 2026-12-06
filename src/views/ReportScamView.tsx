import { CheckCircle2, ImagePlus, Send, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { useScamStore } from '../context/ScamStoreContext';
import { SCAM_CATEGORIES } from '../lib/constants';
import { inferIdentifierType } from '../lib/scamStore';
import { validateIdentifier, type ValidationMode } from '../lib/validation';

interface ReportScamViewProps {
  onNotify: (message: string) => void;
  onViewCommunity: () => void;
}

const REPORT_TYPES: Array<{ id: ValidationMode; label: string; placeholder: string }> = [
  {
    id: 'auto',
    label: 'Auto (Phone / UPI / Link)',
    placeholder: 'e.g. +91 98765 43210, scammer@okaxis, or fake-bank.in',
  },
  {
    id: 'phone',
    label: 'Phone Number',
    placeholder: 'Enter 10-digit phone number (e.g. +91 98765 43210)',
  },
  {
    id: 'upi',
    label: 'UPI ID',
    placeholder: 'Enter UPI ID (e.g. scammer@okaxis)',
  },
  {
    id: 'url',
    label: 'Website Link',
    placeholder: 'Enter website link (e.g. fake-bank.in)',
  },
];

export function ReportScamView({ onNotify, onViewCommunity }: ReportScamViewProps) {
  const { addReport } = useScamStore();
  const [identifierMode, setIdentifierMode] = useState<ValidationMode>('auto');
  const [identifier, setIdentifier] = useState('');
  const [category, setCategory] = useState(SCAM_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeConfig =
    REPORT_TYPES.find((item) => item.id === identifierMode) ?? REPORT_TYPES[0];

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select an image file (PNG, JPG, or WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearPreview = () => {
    setScreenshotPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleIdentifierChange = (nextValue: string) => {
    setIdentifier(nextValue);
    if (
      identifierMode === 'phone' &&
      nextValue.trim() &&
      !/^[+\d\s()-]+$/.test(nextValue.trim())
    ) {
      setIdentifierError(
        'Invalid input: phone number can only contain digits, spaces, dashes, or +91.'
      );
    } else {
      setIdentifierError(null);
    }
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idCheck = validateIdentifier(identifier, identifierMode);
    if (!idCheck.valid) {
      setIdentifierError(idCheck.error ?? 'Invalid input.');
      setErrorMsg(idCheck.error ?? 'Invalid input.');
      return;
    }

    const cleanedDesc = description.trim();
    if (cleanedDesc.length < 10) {
      setErrorMsg('Please write a short description of what happened (at least 10 characters).');
      return;
    }

    setIdentifierError(null);
    setErrorMsg(null);
    const cleanedId = identifier.trim();
    const identifierType = idCheck.detectedType ?? inferIdentifierType(cleanedId);
    const { incremented } = addReport({
      identifier: cleanedId,
      identifierType,
      category,
      description: cleanedDesc,
      source: 'user',
    });

    setIdentifier('');
    setDescription('');
    clearPreview();
    setSubmittedNotice(true);
    onNotify(
      incremented
        ? 'Matched an existing scam and increased its report count. Thank you!'
        : 'Scam report saved. Thank you for protecting others!'
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Report a Scam
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300">
          Help warn others before they pay or share an OTP. Your report appears right away in Check
          a Number and Community Reports.
        </p>
      </div>

      {submittedNotice && (
        <div
          role="status"
          className="bg-green-50 dark:bg-green-950/60 border border-green-200 dark:border-green-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-green-900 dark:text-green-200 text-sm font-semibold">
            <CheckCircle2
              className="w-5 h-5 text-green-700 dark:text-green-400 shrink-0"
              aria-hidden="true"
            />
            <span>Your report is live in the community store.</span>
          </div>
          <button
            type="button"
            onClick={onViewCommunity}
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-green-300 dark:border-green-700 text-green-800 dark:text-green-300 text-sm font-semibold hover:bg-green-100/50 dark:hover:bg-green-950 transition-colors whitespace-nowrap"
          >
            View Community Reports
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5"
      >
        {/* Identifier Type Selector */}
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
            What type of scam detail are you reporting?
          </span>
          <div role="group" aria-label="Identifier type" className="flex flex-wrap gap-2">
            {REPORT_TYPES.map((typeOption) => {
              const isActive = identifierMode === typeOption.id;
              return (
                <button
                  key={typeOption.id}
                  type="button"
                  onClick={() => {
                    setIdentifierMode(typeOption.id);
                    setIdentifierError(null);
                    setErrorMsg(null);
                  }}
                  aria-pressed={isActive}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white font-semibold'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {typeOption.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="report-identifier"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
          >
            {identifierMode === 'auto'
              ? 'Phone number, UPI ID, or website link'
              : activeConfig.label}
          </label>
          <input
            id="report-identifier"
            type={identifierMode === 'phone' ? 'tel' : 'text'}
            inputMode={identifierMode === 'phone' ? 'tel' : 'text'}
            value={identifier}
            aria-invalid={Boolean(identifierError)}
            aria-describedby={identifierError ? 'report-identifier-error' : undefined}
            onChange={(e) => handleIdentifierChange(e.target.value)}
            placeholder={activeConfig.placeholder}
            className={`w-full min-h-[48px] px-4 py-3 rounded-xl border bg-slate-50/70 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 ${
              identifierError
                ? 'border-red-400 dark:border-red-500 focus:ring-red-600'
                : 'border-slate-300 dark:border-slate-700 focus:ring-blue-700 dark:focus:ring-blue-500'
            }`}
          />
          {identifierError && (
            <p
              id="report-identifier-error"
              role="alert"
              className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-400"
            >
              {identifierError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="report-category"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
          >
            Scam category
          </label>
          <select
            id="report-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
          >
            {SCAM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="report-description"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
          >
            What happened? (in simple words)
          </label>
          <textarea
            id="report-description"
            rows={4}
            value={description}
            aria-invalid={Boolean(errorMsg && description.trim().length < 10)}
            aria-describedby={errorMsg ? 'report-form-error' : undefined}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Example: Caller claimed to be from courier customs and asked for Rs 500 via UPI link."
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
          />
        </div>

        {/* Optional screenshot preview only — NOT stored */}
        <div className="space-y-2">
          <label
            htmlFor="report-screenshot-input"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Optional screenshot (preview only, not stored)
          </label>
          {!screenshotPreview ? (
            <label
              htmlFor="report-screenshot-input"
              className="flex items-center justify-center gap-2.5 min-h-[72px] px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 hover:bg-blue-50/40 dark:hover:bg-blue-950/40 hover:border-blue-300 dark:hover:border-blue-700 cursor-pointer transition-colors"
            >
              <ImagePlus
                className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0"
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Attach a screenshot to double-check details
              </span>
              <input
                ref={fileInputRef}
                id="report-screenshot-input"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 flex items-center gap-4">
              <img
                src={screenshotPreview}
                alt="Report screenshot preview"
                className="w-20 h-20 object-contain rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Preview attached
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Only your text report is saved; this image stays in your browser memory only.
                </p>
              </div>
              <button
                type="button"
                onClick={clearPreview}
                aria-label="Remove screenshot preview"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {errorMsg && errorMsg !== identifierError && (
          <p
            id="report-form-error"
            role="alert"
            className="text-sm font-medium text-red-700 dark:text-red-400"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Submit Scam Report</span>
        </button>
      </form>
    </div>
  );
}
