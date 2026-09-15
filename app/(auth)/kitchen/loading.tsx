export default function KitchenLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex justify-between items-center bg-gradient-to-r from-slate-900 to-amber-950 p-6 rounded-2xl">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-800 rounded-lg" />
          <div className="h-4 w-80 bg-slate-800/60 rounded-md" />
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-24 bg-slate-800 rounded-xl" />
          <div className="h-10 w-24 bg-slate-800 rounded-xl" />
        </div>
      </div>

      {/* Kanban Board Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((col) => (
          <div
            key={col}
            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="h-5 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-5 w-8 bg-slate-200 dark:bg-slate-800 rounded-full" />
            </div>

            <div className="space-y-3">
              {[1, 2, 3].map((card) => (
                <div
                  key={card}
                  className="p-4 border border-slate-100 dark:border-slate-800 rounded-xl space-y-3 bg-slate-50/50 dark:bg-slate-900/40"
                >
                  <div className="flex justify-between items-center">
                    <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3.5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
