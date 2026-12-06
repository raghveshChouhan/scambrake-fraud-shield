import { ArrowRight, Flag, Gauge, ScanSearch, Search } from 'lucide-react';
import type { NavTab } from '../types/scam';

interface HowToUseViewProps {
  onNavigate: (tab: NavTab) => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Check a number',
    sentence:
      'Enter any unknown phone number, UPI ID, or website link to see if others in India have already reported it.',
    Icon: Search,
    actionLabel: 'Go to Check a Number',
    targetTab: 'check-number' as NavTab,
  },
  {
    number: '02',
    title: 'Analyse a message or screenshot',
    sentence:
      'Paste a suspicious SMS or WhatsApp message, or upload a screenshot, to check for common scam tricks.',
    Icon: ScanSearch,
    actionLabel: 'Open AI Scam Detector',
    targetTab: 'ai-detector' as NavTab,
  },
  {
    number: '03',
    title: 'Understand the results',
    sentence:
      'Read the clear risk score, tap each warning sign to learn why it is risky, and share a ready-made alert with your family.',
    Icon: Gauge,
    actionLabel: 'Try a sample scan on Home',
    targetTab: 'home' as NavTab,
  },
  {
    number: '04',
    title: 'Report suspicious numbers',
    sentence:
      'Publish confirmed scam numbers, links, or UPI IDs in one tap so other people pause before paying or sharing an OTP.',
    Icon: Flag,
    actionLabel: 'Report a Scam',
    targetTab: 'report-scam' as NavTab,
  },
];

export function HowToUseView({ onNavigate }: HowToUseViewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          How to Use ScamBrake
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300">
          Four simple steps to pause and verify before you click, pay, or share an OTP.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {STEPS.map((step) => {
          const Icon = step.Icon;
          return (
            <article
              key={step.number}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                    Step {step.number}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">{step.title}</h2>
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.sentence}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(step.targetTab)}
                className="min-h-[44px] w-full sm:w-auto self-start px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:border-blue-200 dark:hover:border-blue-700 hover:text-blue-800 dark:hover:text-blue-300 text-slate-800 dark:text-slate-200 text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>{step.actionLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
