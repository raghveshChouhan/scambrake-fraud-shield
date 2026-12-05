import { ArrowRight, Flag, ScanSearch, Search, ShieldAlert, Users } from 'lucide-react';
import { useState } from 'react';
import { ResultCard } from '../components/ResultCard';
import { ResultSkeleton } from '../components/ResultSkeleton';
import { useScamStore } from '../context/ScamStoreContext';
import { analyzeScamInput, SAMPLE_PRESETS } from '../lib/constants';
import { validateScanMessage } from '../lib/validation';
import type { NavTab, ScamAnalysisResult } from '../types/scam';

interface HomeViewProps {
  onNavigate: (tab: NavTab) => void;
  onNotify: (message: string) => void;
}

export function HomeView({ onNavigate, onNotify }: HomeViewProps) {
  const { totalCommunityReports } = useScamStore();
  const [inputText, setInputText] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [scanRunId, setScanRunId] = useState(0);

  const runScan = async (textToScan: string) => {
    const check = validateScanMessage(textToScan, false);
    if (!check.valid) {
      setValidationError(check.error ?? 'Invalid input.');
      return;
    }

    const cleaned = textToScan.trim();
    setValidationError(null);
    setIsScanning(true);
    setResult(null);

    const analysis = await analyzeScamInput({ text: cleaned });
    setResult(analysis);
    setScanRunId((prev) => prev + 1);
    setIsScanning(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runScan(inputText);
  };

  const handleSampleClick = (sampleText: string) => {
    setInputText(sampleText);
    void runScan(sampleText);
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Hero + Embedded Quick Scan */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15]">
            Pause. Verify. Stop scams before you pay or share an OTP.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Paste any suspicious SMS, WhatsApp message, phone number, UPI ID, or link to get a
            calm, plain-language check in seconds.
          </p>
        </div>

        {/* Embedded Quick Scan Box */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="home-quick-scan" className="sr-only">
              Paste a suspicious message or type a phone number, UPI ID, or link
            </label>
            <textarea
              id="home-quick-scan"
              rows={4}
              value={inputText}
              aria-invalid={Boolean(validationError)}
              aria-describedby={validationError ? 'home-quick-scan-error' : undefined}
              onChange={(e) => {
                setInputText(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Paste a suspicious message OR type a phone number, UPI ID, or link (e.g. +91 90000 11111 or sbi-kyc-update.in)..."
              className="w-full rounded-2xl border border-slate-300 bg-slate-50/70 px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 transition-colors"
            />
            {validationError && (
              <p id="home-quick-scan-error" role="alert" className="mt-2 text-sm font-medium text-red-700">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* 3 Sample Chips */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600">
                Try an example to see how it works:
              </span>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSampleClick(preset.text)}
                    disabled={isScanning}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 text-slate-700 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isScanning}
              className="min-h-[48px] px-7 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <ScanSearch className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{isScanning ? 'Scanning...' : 'Scan Now'}</span>
            </button>
          </div>
        </form>

        {/* Inline Result Area */}
        {(isScanning || result) && (
          <div className="mt-8 pt-8 border-t border-slate-200">
            {isScanning ? (
              <ResultSkeleton />
            ) : result ? (
              <ResultCard key={scanRunId} result={result} onNotify={onNotify} />
            ) : null}
          </div>
        )}
      </section>

      {/* Live Community Counter */}
      <section
        aria-label="Community protection counter"
        className="bg-blue-50/70 border border-blue-200/80 rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg sm:text-xl font-bold text-slate-900">
              <span className="tabular-nums text-blue-800">{totalCommunityReports}</span> scams
              reported by the community
            </p>
            <p className="text-sm text-slate-600">
              Shared reports help warn others across India before money is lost.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('community')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-blue-200 text-blue-800 text-sm font-semibold hover:bg-blue-100/60 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Browse Reports</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </section>

      {/* Family Safe Code Shield Banner */}
      <section
        aria-label="Family Safe Code against AI voice scams"
        className="bg-white border border-slate-200 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Family Safe Code (Anti-AI Voice Scam)
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Create a private family group and get a new secret code every Monday—so AI voice-clone
            scammers cannot fool your parents.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('family-code')}
          className="min-h-[48px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Open Family Code</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </section>

      {/* 3 Short Feature Tiles */}
      <section aria-label="Core tools" className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => onNavigate('check-number')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-300 hover:bg-blue-50/20 transition-colors flex flex-col justify-between gap-4 min-h-[160px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Search className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Check a Number or Link</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Look up a phone number, UPI ID, or website to see if others have reported it.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
            <span>Search database</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ai-detector')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-300 hover:bg-blue-50/20 transition-colors flex flex-col justify-between gap-4 min-h-[160px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Scan a Screenshot</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Upload a WhatsApp, SMS, or UPI payment screenshot for a clear risk breakdown.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
            <span>Open AI Detector</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('report-scam')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-300 hover:bg-blue-50/20 transition-colors flex flex-col justify-between gap-4 min-h-[160px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Flag className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Report a Scam</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Add a scam number, fake link, or UPI ID in under a minute to protect your family.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
            <span>Submit a report</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>
      </section>
    </div>
  );
}
