import { AlertOctagon, ArrowRight, Info, Search } from 'lucide-react';
import { useState } from 'react';
import { useScamStore } from '../context/ScamStoreContext';
import { validateIdentifier, type ValidationMode } from '../lib/validation';
import type { ScamReport } from '../types/scam';

interface CheckNumberViewProps {
  onScanWithAi: (prefillText: string) => void;
  onNotify: (message: string) => void;
}

const QUICK_EXAMPLES = ['+91 90000 11111', 'sbi-kyc-update.in', 'refund-upi@okaxis'];

const MODE_OPTIONS: Array<{ id: ValidationMode; label: string; placeholder: string }> = [
  { id: 'auto', label: 'All (Auto)', placeholder: 'Enter phone number, UPI ID, or link...' },
  { id: 'phone', label: 'Phone Number', placeholder: 'Enter 10-digit phone number (e.g. +91 90000 11111)' },
  { id: 'upi', label: 'UPI ID', placeholder: 'Enter UPI ID (e.g. refund-upi@okaxis)' },
  { id: 'url', label: 'Website Link', placeholder: 'Enter website link (e.g. sbi-kyc-update.in)' },
];

export function CheckNumberView({ onScanWithAi, onNotify }: CheckNumberViewProps) {
  const { findByIdentifier, incrementReport } = useScamStore();
  const [mode, setMode] = useState<ValidationMode>('auto');
  const [query, setQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [matchedReport, setMatchedReport] = useState<ScamReport | undefined>(undefined);

  const activeModeConfig = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];

  const runSearch = (value: string, activeMode: ValidationMode = mode) => {
    const check = validateIdentifier(value, activeMode);
    if (!check.valid) {
      setValidationError(check.error ?? 'Invalid input.');
      setSearchedQuery(null);
      setMatchedReport(undefined);
      return;
    }

    const trimmed = value.trim();
    setValidationError(null);
    setSearchedQuery(trimmed);
    setMatchedReport(findByIdentifier(trimmed));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query, mode);
  };

  const handleModeChange = (nextMode: ValidationMode) => {
    setMode(nextMode);
    setValidationError(null);
    setSearchedQuery(null);
    setMatchedReport(undefined);
  };

  const handleInputChange = (nextValue: string) => {
    setQuery(nextValue);
    if (mode === 'phone' && nextValue.trim() && !/^[+\d\s()-]+$/.test(nextValue.trim())) {
      setValidationError(
        'Invalid input: phone number can only contain digits, spaces, dashes, or +91.'
      );
    } else if (validationError) {
      setValidationError(null);
    }
  };

  const handleConfirmMatch = () => {
    if (!matchedReport) return;
    const updated = incrementReport(matchedReport.id);
    if (updated) {
      setMatchedReport(updated);
      onNotify('Report count updated. Thanks for helping others stay safe.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Check a Number, UPI ID, or Link
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300">
          Search our community database before you answer, pay, or click. Formats like{' '}
          <span className="font-mono-data text-slate-800 dark:text-slate-200">+91 90000 11111</span>{' '}
          or <span className="font-mono-data text-slate-800 dark:text-slate-200">9000011111</span>{' '}
          both match.
        </p>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        {/* Input Type Selector */}
        <div
          role="group"
          aria-label="Choose what you want to check"
          className="flex flex-wrap gap-2"
        >
          {MODE_OPTIONS.map((option) => {
            const isActive = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleModeChange(option.id)}
                aria-pressed={isActive}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white font-semibold'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label htmlFor="check-identifier-input" className="sr-only">
                {activeModeConfig.label}
              </label>
              <input
                id="check-identifier-input"
                type={mode === 'phone' ? 'tel' : 'text'}
                inputMode={mode === 'phone' ? 'tel' : 'text'}
                value={query}
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? 'check-identifier-error' : undefined}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder={activeModeConfig.placeholder}
                className={`w-full min-h-[48px] px-4 py-3 rounded-xl border bg-slate-50/70 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 ${
                  validationError
                    ? 'border-red-400 dark:border-red-500 focus:ring-red-600'
                    : 'border-slate-300 dark:border-slate-700 focus:ring-blue-700 dark:focus:ring-blue-500'
                }`}
              />
            </div>
            <button
              type="submit"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Check Now</span>
            </button>
          </div>

          {validationError && (
            <p
              id="check-identifier-error"
              role="alert"
              className="text-sm font-medium text-red-700 dark:text-red-400"
            >
              {validationError}
            </p>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Quick examples:
          </span>
          {QUICK_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setMode('auto');
                setQuery(example);
                runSearch(example, 'auto');
              }}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:border-blue-200 dark:hover:border-blue-700 text-xs font-mono-data text-slate-700 dark:text-slate-200 transition-colors"
            >
              {example}
            </button>
          ))}
        </div>
      </section>

      {/* Lookup Result */}
      {searchedQuery !== null && (
        <section aria-live="polite">
          {matchedReport ? (
            <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800/80 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-sm font-bold">
                  <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Reported Scam Warning</span>
                </span>
                <span className="text-sm font-bold text-red-700 dark:text-red-400 tabular-nums">
                  {matchedReport.reportCount} community reports
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  Matched Identifier ({matchedReport.identifierType})
                </p>
                <p className="text-lg font-bold font-mono-data text-slate-900 dark:text-slate-50 break-all">
                  {matchedReport.identifier}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-red-50/50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/70 space-y-1.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Category: {matchedReport.category}
                </p>
                <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                  {matchedReport.description}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmMatch}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold transition-colors"
                >
                  I also got this (+1 report)
                </button>
                <button
                  type="button"
                  onClick={() => onScanWithAi(searchedQuery)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Analyse full message with AI</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                    No reports yet. That doesn&apos;t mean it&apos;s safe
                  </h2>
                  <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    We found no matching community reports for{' '}
                    <span className="font-mono-data font-medium text-slate-900 dark:text-slate-100">
                      {searchedQuery}
                    </span>
                    . Scammers create new phone numbers and links every day.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onScanWithAi(searchedQuery)}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Scan the message with AI</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
