import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  PhoneCall,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useScamStore } from '../context/ScamStoreContext';
import { inferIdentifierType } from '../lib/scamStore';
import { validateIdentifier } from '../lib/validation';
import type { RedFlag, ScamAnalysisResult } from '../types/scam';

interface ResultCardProps {
  result: ScamAnalysisResult;
  onNotify: (message: string) => void;
}

export function ResultCard({ result, onNotify }: ResultCardProps) {
  const { findByIdentifier, addReport, incrementReport } = useScamStore();
  const [expandedFlags, setExpandedFlags] = useState<Record<number, boolean>>({ 0: true });
  const [copied, setCopied] = useState(false);
  const [published, setPublished] = useState(false);
  const [manualIdentifier, setManualIdentifier] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [showManualInput, setShowManualInput] = useState(false);
  const [animatedScore, setAnimatedScore] = useState(0);
  const baseId = useId();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimatedScore(result.riskScore);
    });
    return () => cancelAnimationFrame(frame);
  }, [result.riskScore]);

  const effectiveIdentifier = result.extractedIdentifier.trim() || manualIdentifier.trim();
  const existingCommunityMatch = effectiveIdentifier
    ? findByIdentifier(effectiveIdentifier)
    : undefined;

  const verdictStyles =
    result.verdict === 'High Risk'
      ? {
          ringStroke: '#DC2626',
          ringTrackClass: 'stroke-red-100 dark:stroke-red-950',
          scoreText: 'text-red-700 dark:text-red-400',
          badgeBg:
            'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800/80',
          Icon: ShieldAlert,
        }
      : result.verdict === 'Suspicious'
        ? {
            ringStroke: '#D97706',
            ringTrackClass: 'stroke-amber-100 dark:stroke-amber-950',
            scoreText: 'text-amber-800 dark:text-amber-400',
            badgeBg:
              'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800/80',
            Icon: AlertTriangle,
          }
        : {
            ringStroke: '#15803D',
            ringTrackClass: 'stroke-green-100 dark:stroke-green-950',
            scoreText: 'text-green-800 dark:text-green-400',
            badgeBg:
              'bg-green-50 dark:bg-green-950/60 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800/80',
            Icon: ShieldCheck,
          };

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  const toggleFlag = (idx: number) => {
    setExpandedFlags((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const getFlagPillStyle = (severity: RedFlag['severity'], isOpen: boolean) => {
    if (severity === 'high') {
      return isOpen
        ? 'bg-red-100 dark:bg-red-950/80 text-red-900 dark:text-red-100 border-red-300 dark:border-red-700'
        : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800/70 hover:bg-red-100/80 dark:hover:bg-red-950/70';
    }
    if (severity === 'medium') {
      return isOpen
        ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-950 dark:text-amber-100 border-amber-300 dark:border-amber-700'
        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800/70 hover:bg-amber-100/80 dark:hover:bg-amber-950/70';
    }
    return isOpen
      ? 'bg-green-100 dark:bg-green-950/80 text-green-900 dark:text-green-100 border-green-300 dark:border-green-700'
      : 'bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800/70 hover:bg-green-100/80 dark:hover:bg-green-950/70';
  };

  const handleCopyWhatsApp = async () => {
    const textToCopy = result.whatsappWarning;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      if (typeof document.execCommand === 'function') {
        document.execCommand('copy');
      }
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onNotify('WhatsApp family alert copied to clipboard.');
    window.setTimeout(() => setCopied(false), 3000);
  };

  const handlePublish = () => {
    if (!result.extractedIdentifier.trim()) {
      if (!showManualInput) {
        setShowManualInput(true);
        return;
      }
      const idCheck = validateIdentifier(manualIdentifier, 'auto');
      if (!idCheck.valid) {
        setManualError(idCheck.error ?? 'Invalid input.');
        return;
      }
    }

    setManualError(null);
    if (existingCommunityMatch) {
      incrementReport(existingCommunityMatch.identifier);
    } else {
      const idType =
        result.identifierType !== 'none'
          ? result.identifierType
          : inferIdentifierType(effectiveIdentifier);
      addReport({
        identifier: effectiveIdentifier,
        identifierType: idType,
        category: result.scamCategory,
        description: result.summary,
        source: 'ai',
      });
    }

    setPublished(true);
    setShowManualInput(false);
    onNotify('Reported. Thanks for protecting others.');
  };

  const VerdictIcon = verdictStyles.Icon;

  return (
    <section
      aria-label="Scan result"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden"
    >
      {/* Top Score + Verdict Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {/* Animated Risk Score Ring */}
          <div className="flex items-center gap-4 shrink-0">
            <div
              role="img"
              aria-label={`Risk score ${result.riskScore} out of 100, ${result.verdict}`}
              className="relative w-24 h-24 flex items-center justify-center shrink-0"
            >
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  className={verdictStyles.ringTrackClass}
                  strokeWidth="9"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={verdictStyles.ringStroke}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className={`text-2xl font-bold tabular-nums leading-none ${verdictStyles.scoreText}`}
                >
                  {result.riskScore}
                </span>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-1">
                  out of 100
                </span>
              </div>
            </div>
          </div>

          {/* Verdict, Category, Community Match */}
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold border whitespace-nowrap ${verdictStyles.badgeBg}`}
              >
                <VerdictIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{result.verdict}</span>
              </span>

              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {result.scamCategory}
              </span>
            </div>

            {effectiveIdentifier && (
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Detected identifier:{' '}
                <span className="font-mono-data font-medium text-slate-900 dark:text-slate-50 break-all">
                  {effectiveIdentifier}
                </span>
              </p>
            )}

            {existingCommunityMatch && (
              <div
                role="status"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 text-sm font-semibold"
              >
                <span aria-hidden="true">⚠️</span>
                <span>
                  Already reported{' '}
                  <span className="tabular-nums">{existingCommunityMatch.reportCount}</span> times in
                  Community
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        <p className="mt-4 text-base text-slate-700 dark:text-slate-300 leading-relaxed">
          {result.summary}
        </p>
      </div>

      {/* Expandable Red Flag Pill Badges */}
      {result.redFlags.length > 0 && (
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Warning Signs Found (tap any pill to read why)
          </h3>

          <div className="flex flex-wrap gap-2">
            {result.redFlags.map((flag, idx) => {
              const isOpen = Boolean(expandedFlags[idx]);
              const panelId = `${baseId}-flag-${idx}`;
              return (
                <button
                  key={`${flag.label}-${idx}`}
                  type="button"
                  onClick={() => toggleFlag(idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full border inline-flex items-center gap-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400 ${getFlagPillStyle(
                    flag.severity,
                    isOpen
                  )}`}
                >
                  <span>{flag.label}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {result.redFlags.map((flag, idx) => {
              const isOpen = Boolean(expandedFlags[idx]);
              if (!isOpen) return null;
              const panelId = `${baseId}-flag-${idx}`;
              return (
                <div
                  key={`${flag.label}-detail-${idx}`}
                  id={panelId}
                  className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300"
                >
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {flag.label}:{' '}
                  </span>
                  <span>{flag.explanation}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* What To Do Next */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800">
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
            What to do next
          </h3>
          <p className="text-base text-slate-800 dark:text-slate-200 leading-relaxed">
            {result.nextStep}
          </p>
        </div>
      </div>

      {/* Action Hub */}
      <div className="p-5 sm:p-6 space-y-4 bg-white dark:bg-slate-900">
        {showManualInput && !result.extractedIdentifier && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <label
              htmlFor={`${baseId}-manual-id`}
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              No phone number, UPI ID, or link was found automatically. Type the suspicious
              identifier to publish:
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id={`${baseId}-manual-id`}
                type="text"
                value={manualIdentifier}
                aria-invalid={Boolean(manualError)}
                aria-describedby={manualError ? `${baseId}-manual-error` : undefined}
                onChange={(e) => {
                  setManualIdentifier(e.target.value);
                  if (manualError) setManualError(null);
                }}
                placeholder="e.g. +91 98765 43210, fake@okaxis, or scam-link.in"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handlePublish}
                disabled={!manualIdentifier.trim()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                Save Report
              </button>
            </div>
            {manualError && (
              <p
                id={`${baseId}-manual-error`}
                role="alert"
                className="text-sm font-medium text-red-700 dark:text-red-400"
              >
                {manualError}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handlePublish}
            disabled={published}
            className={`flex-1 min-h-[48px] px-5 py-3 rounded-xl text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400 ${
              published
                ? 'bg-green-50 dark:bg-green-950/60 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-800 cursor-default'
                : 'bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
            }`}
          >
            {published ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Published to Community</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Publish to Community Reports</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="flex-1 min-h-[48px] px-5 py-3 rounded-xl text-sm sm:text-base font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
          >
            {copied ? (
              <>
                <Check
                  className="w-4 h-4 text-green-700 dark:text-green-400 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-green-800 dark:text-green-300">Copied!</span>
              </>
            ) : (
              <>
                <Copy
                  className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0"
                  aria-hidden="true"
                />
                <span>Copy WhatsApp Family Alert</span>
              </>
            )}
          </button>
        </div>

        {/* Emergency Strip — shown automatically ONLY when verdict is "High Risk" */}
        {result.verdict === 'High Risk' && (
          <div
            role="region"
            aria-label="Emergency scam helpline"
            className="rounded-xl bg-red-600 dark:bg-red-700 text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-0.5">
              <p className="text-sm font-bold">Already paid or shared an OTP?</p>
              <p className="text-xs sm:text-sm text-red-50">
                Act within the first hour to help freeze the transfer.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="tel:1930"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-red-700 font-bold text-sm inline-flex items-center gap-1.5 hover:bg-red-50 transition-colors whitespace-nowrap"
              >
                <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Call 1930</span>
              </a>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-red-700 dark:bg-red-800 border border-red-300 dark:border-red-400 text-white font-semibold text-sm inline-flex items-center gap-1.5 hover:bg-red-800 dark:hover:bg-red-900 transition-colors whitespace-nowrap"
              >
                <span>Report at cybercrime.gov.in</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
