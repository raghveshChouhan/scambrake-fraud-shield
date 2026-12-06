import { ExternalLink, PhoneCall, ShieldCheck } from 'lucide-react';
import type { NavTab } from '../types/scam';

interface SiteFooterProps {
  onNavigate: (tab: NavTab) => void;
}

const VERIFICATION_LINKS: Array<{ id: NavTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'how-to-use', label: 'How to Use' },
  { id: 'check-number', label: 'Check a Number' },
  { id: 'ai-detector', label: 'AI Scam Detector' },
];

const COMMUNITY_LINKS: Array<{ id: NavTab; label: string }> = [
  { id: 'report-scam', label: 'Report a Scam' },
  { id: 'community', label: 'Community Reports' },
  { id: 'family-code', label: 'Family Group' },
  { id: 'stay-safe', label: 'Stay Safe' },
];

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand & Privacy Column */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 min-h-[44px] -ml-1 px-1 rounded-lg hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
            >
              <ShieldCheck
                className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0"
                aria-hidden="true"
              />
              <span>ScamBrake</span>
            </button>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm">
              Pause, verify, and protect your family before you pay, share an OTP, or click a link.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              No login required <span aria-hidden="true">·</span> Screenshots are checked securely
              and never stored
            </p>
          </div>

          {/* Verification Tools Column */}
          <nav aria-label="Footer verification links" className="lg:col-span-2 space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Verification
            </h2>
            <ul className="space-y-1">
              {VERIFICATION_LINKS.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="min-h-[40px] inline-flex items-center text-sm text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Community & Family Column */}
          <nav aria-label="Footer community links" className="lg:col-span-3 space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Community &amp; Family
            </h2>
            <ul className="space-y-1">
              {COMMUNITY_LINKS.map((item) => {
                const isStaySafe = item.id === 'stay-safe';
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`min-h-[40px] inline-flex items-center text-sm transition-colors whitespace-nowrap rounded hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        isStaySafe
                          ? 'font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400'
                          : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Emergency Help Column */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              24/7 Emergency Help
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Lost money or shared an OTP? Report within the first hour to help freeze transfers.
            </p>
            <div className="flex flex-wrap sm:flex-col items-start gap-2.5 pt-0.5">
              <a
                href="tel:1930"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
              >
                <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Helpline 1930</span>
              </a>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-blue-700 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
              >
                <span>cybercrime.gov.in</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Disclaimer & Attribution */}
        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          <p>ScamBrake is an AI aid, not a legal verdict. When in doubt, call 1930.</p>
          <p className="text-slate-500 dark:text-slate-400">
            © 2026 ScamBrake <span aria-hidden="true">·</span> Public digital-safety guide for India
          </p>
        </div>
      </div>
    </footer>
  );
}
