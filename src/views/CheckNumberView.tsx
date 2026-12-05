import { AlertOctagon, ArrowRight, Info, Search } from 'lucide-react';
import { useState } from 'react';
import { useScamStore } from '../context/ScamStoreContext';
import type { ScamReport } from '../types/scam';

interface CheckNumberViewProps {
  onScanWithAi: (prefillText: string) => void;
  onNotify: (message: string) => void;
}

const QUICK_EXAMPLES = ['+91 90000 11111', 'sbi-kyc-update.in', 'refund-upi@okaxis'];

export function CheckNumberView({ onScanWithAi, onNotify }: CheckNumberViewProps) {
  const { findByIdentifier, incrementReport } = useScamStore();
  const [query, setQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [matchedReport, setMatchedReport] = useState<ScamReport | undefined>(undefined);

  const runSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setSearchedQuery(trimmed);
    setMatchedReport(findByIdentifier(trimmed));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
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
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Check a Number, UPI ID, or Link
        </h1>
        <p className="text-base text-slate-600">
          Search our community database before you answer, pay, or click. Formats like{' '}
          <span className="font-mono-data text-slate-800">+91 90000 11111</span> or{' '}
          <span className="font-mono-data text-slate-800">9000011111</span> both match.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="check-identifier-input" className="sr-only">
              Phone number, UPI ID, or website link
            </label>
            <input
              id="check-identifier-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter phone number, UPI ID, or link..."
              className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-slate-50/70 text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>
          <button
            type="submit"
            disabled={!query.trim()}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Check Now</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Quick examples:</span>
          {QUICK_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setQuery(example);
                runSearch(example);
              }}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-xs font-mono-data text-slate-700 transition-colors"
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
            <div className="bg-white border border-red-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-800 text-sm font-bold">
                  <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Reported Scam Warning</span>
                </span>
                <span className="text-sm font-bold text-red-700 tabular-nums">
                  {matchedReport.reportCount} community reports
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Matched Identifier ({matchedReport.identifierType})
                </p>
                <p className="text-lg font-bold font-mono-data text-slate-900 break-all">
                  {matchedReport.identifier}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-red-50/50 border border-red-100 space-y-1.5">
                <p className="text-sm font-semibold text-slate-900">
                  Category: {matchedReport.category}
                </p>
                <p className="text-base text-slate-700 leading-relaxed">
                  {matchedReport.description}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmMatch}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold transition-colors"
                >
                  I also got this (+1 report)
                </button>
                <button
                  type="button"
                  onClick={() => onScanWithAi(searchedQuery)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Analyse full message with AI</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-slate-900">
                    No reports yet. That doesn&apos;t mean it&apos;s safe
                  </h2>
                  <p className="text-base text-slate-600 leading-relaxed">
                    We found no matching community reports for{' '}
                    <span className="font-mono-data font-medium text-slate-900">
                      {searchedQuery}
                    </span>
                    . Scammers create new phone numbers and links every day.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onScanWithAi(searchedQuery)}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors"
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
