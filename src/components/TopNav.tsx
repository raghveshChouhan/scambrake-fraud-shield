import { Menu, Moon, PhoneCall, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import type { NavTab } from '../types/scam';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'how-to-use', label: 'How to Use' },
  { id: 'check-number', label: 'Check a Number' },
  { id: 'ai-detector', label: 'AI Scam Detector' },
  { id: 'report-scam', label: 'Report a Scam' },
  { id: 'community', label: 'Community Reports' },
  { id: 'family-code', label: 'Family Group' },
  { id: 'stay-safe', label: 'Stay Safe' },
];

export function TopNav({ activeTab, onSelectTab }: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  const isDark = theme === 'dark';

  return (
    <div className="sticky top-0 z-40">
      {/* Slim sticky emergency helpline banner on every page */}
      <div className="bg-blue-950 dark:bg-slate-900 text-white px-3 py-1.5 text-center text-xs sm:text-sm font-medium border-b border-blue-900 dark:border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          <span>Scammed?</span>
          <a
            href="tel:1930"
            className="inline-flex items-center gap-1 font-semibold underline decoration-blue-300 underline-offset-2 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded"
          >
            <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
            Call 1930
          </a>
          <span>or report at</span>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline decoration-blue-300 underline-offset-2 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded"
          >
            cybercrime.gov.in
          </a>
        </div>
      </div>

      {/* Main Navigation Header */}
      <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="inline-flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400 rounded-lg"
          >
            <ShieldCheck
              className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0"
              aria-hidden="true"
            />
            <span>ScamBrake</span>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const isStaySafe = item.id === 'stay-safe';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative px-2 xl:px-3 py-2 text-[13px] xl:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isStaySafe
                      ? isActive
                        ? 'text-emerald-900 dark:text-emerald-100 bg-emerald-100 dark:bg-emerald-900/80 border border-emerald-300 dark:border-emerald-700 font-semibold focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400'
                        : 'text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/70 font-semibold focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400'
                      : isActive
                        ? 'text-blue-700 dark:text-blue-300 bg-blue-50/80 dark:bg-blue-950/70 font-semibold focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/80 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-2 xl:inset-x-3 -bottom-[11px] h-0.5 rounded-full ${
                        isStaySafe
                          ? 'bg-emerald-700 dark:bg-emerald-400'
                          : 'bg-blue-700 dark:bg-blue-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Theme Toggle + Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={isDark}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 xl:px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1 shadow-sm"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const isStaySafe = item.id === 'stay-safe';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full text-left px-4 py-3 rounded-xl text-base font-medium min-h-[44px] flex items-center justify-between transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isStaySafe
                      ? isActive
                        ? 'bg-emerald-700 dark:bg-emerald-600 text-white font-semibold focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400'
                        : 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 font-semibold focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400'
                      : isActive
                        ? 'bg-blue-700 dark:bg-blue-600 text-white font-semibold focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      className={`text-xs ${isStaySafe ? 'text-emerald-100' : 'text-blue-100'}`}
                    >
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>
    </div>
  );
}
