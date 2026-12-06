import { Flag, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useScamStore } from '../context/ScamStoreContext';
import type { NavTab, ReportSource } from '../types/scam';

interface CommunityReportsViewProps {
  onNavigate: (tab: NavTab) => void;
}

const SOURCE_LABELS: Record<ReportSource, string> = {
  seed: 'Seed',
  ai: 'AI',
  user: 'User',
};

export function CommunityReportsView({ onNavigate }: CommunityReportsViewProps) {
  const { reports, totalCommunityReports } = useScamStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortMode, setSortMode] = useState<'smart' | 'newest' | 'most-reported'>('smart');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(reports.map((r) => r.category))).sort();
    return ['All', ...unique];
  }, [reports]);

  const filteredReports = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = reports.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        item.identifier.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortMode === 'most-reported') {
        if (b.reportCount !== a.reportCount) return b.reportCount - a.reportCount;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      // 'smart' (newest + most-reported first): surface newly user/AI-added reports right away alongside high-count reports
      const aIsNonSeed = a.source !== 'seed' ? 1 : 0;
      const bIsNonSeed = b.source !== 'seed' ? 1 : 0;
      if (bIsNonSeed !== aIsNonSeed) return bIsNonSeed - aIsNonSeed;
      if (bIsNonSeed === 1) {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (b.reportCount !== a.reportCount) return b.reportCount - a.reportCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [reports, searchQuery, selectedCategory, sortMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Community Reports
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {totalCommunityReports}
            </span>{' '}
            total reports across{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {reports.length}
            </span>{' '}
            verified suspicious numbers, UPI IDs, and links.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('report-scam')}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Report a Scam</span>
        </button>
      </div>

      {/* Search, Sort & Category Filters */}
      <section
        aria-label="Filter community reports"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="community-search" className="sr-only">
              Search reported numbers, UPI IDs, links, or descriptions
            </label>
            <input
              id="community-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by phone number, UPI ID, link, or keyword..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
            />
          </div>

          <div
            role="group"
            aria-label="Sort reports"
            className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 self-start"
          >
            <button
              type="button"
              onClick={() => setSortMode('smart')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                sortMode === 'smart'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Top &amp; Recent
            </button>
            <button
              type="button"
              onClick={() => setSortMode('most-reported')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                sortMode === 'most-reported'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Most Reported
            </button>
            <button
              type="button"
              onClick={() => setSortMode('newest')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                sortMode === 'newest'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Newest
            </button>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white font-semibold'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Reports Feed */}
      {filteredReports.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <Flag
            className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto"
            aria-hidden="true"
          />
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No matching community reports found.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Try clearing your search filter, or report a new scam to help others.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReports.map((report) => (
            <article
              key={report.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {report.identifierType}
                    </span>
                    <h2 className="text-base sm:text-lg font-bold font-mono-data text-slate-900 dark:text-slate-50 break-all">
                      {report.identifier}
                    </h2>
                  </div>

                  <span className="shrink-0 px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-xs font-bold tabular-nums whitespace-nowrap">
                    {report.reportCount} reports
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200">
                    {report.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Source: {SOURCE_LABELS[report.source]}</span>
                </div>

                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                  {report.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
