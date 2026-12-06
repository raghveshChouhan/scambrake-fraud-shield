export function ResultSkeleton() {
  return (
    <div
      role="status"
      aria-label="Analysing message"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 animate-pulse"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-24 h-24 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
        <div className="flex-1 space-y-3">
          <div className="flex gap-2">
            <div className="h-7 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-full max-w-md rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-11 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-11 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      </div>

      <div className="h-20 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
        Checking for common scam patterns in plain language...
      </p>
    </div>
  );
}
