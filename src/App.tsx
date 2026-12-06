import { useCallback, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toast } from './components/Toast';
import { TopNav } from './components/TopNav';
import { ScamStoreProvider } from './context/ScamStoreContext';
import { ThemeProvider } from './context/ThemeContext';
import type { NavTab } from './types/scam';
import { AiDetectorView } from './views/AiDetectorView';
import { CheckNumberView } from './views/CheckNumberView';
import { CommunityReportsView } from './views/CommunityReportsView';
import { FamilyCodeView } from './views/FamilyCodeView';
import { HomeView } from './views/HomeView';
import { HowToUseView } from './views/HowToUseView';
import { ReportScamView } from './views/ReportScamView';
import { StaySafeView } from './views/StaySafeView';

function ScamBrakeShell() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [aiPrefillText, setAiPrefillText] = useState('');
  const [aiPrefillKey, setAiPrefillKey] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  const navigateTo = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleScanWithAi = useCallback(
    (prefillText: string) => {
      setAiPrefillText(prefillText);
      setAiPrefillKey((prev) => prev + 1);
      navigateTo('ai-detector');
    },
    [navigateTo]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-700 focus:text-white focus:font-semibold"
      >
        Skip to main content
      </a>

      <TopNav activeTab={activeTab} onSelectTab={navigateTo} />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 focus:outline-none"
      >
        {activeTab === 'home' && <HomeView onNavigate={navigateTo} onNotify={notify} />}
        {activeTab === 'how-to-use' && <HowToUseView onNavigate={navigateTo} />}
        {activeTab === 'check-number' && (
          <CheckNumberView onScanWithAi={handleScanWithAi} onNotify={notify} />
        )}
        {activeTab === 'ai-detector' && (
          <AiDetectorView key={aiPrefillKey} initialText={aiPrefillText} onNotify={notify} />
        )}
        {activeTab === 'report-scam' && (
          <ReportScamView
            onNotify={notify}
            onViewCommunity={() => navigateTo('community')}
          />
        )}
        {activeTab === 'community' && <CommunityReportsView onNavigate={navigateTo} />}
        {activeTab === 'stay-safe' && (
          <StaySafeView onOpenFamilyCode={() => navigateTo('family-code')} />
        )}
        {activeTab === 'family-code' && (
          <FamilyCodeView onBack={() => navigateTo('home')} onNotify={notify} />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          <p>ScamBrake is an AI aid, not a legal verdict. When in doubt, call 1930.</p>
          <div className="flex items-center gap-4">
            <a
              href="tel:1930"
              className="font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Helpline 1930
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              cybercrime.gov.in
            </a>
          </div>
        </div>
      </footer>

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <ScamStoreProvider>
          <ScamBrakeShell />
        </ScamStoreProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
