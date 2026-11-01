export default function InventoryLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Banner Stats Skeleton */}
      <div className="flex flex-col lg:flex-row justify-between items-center gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-2xl">
        <div className="space-y-2">
          <div className="h-7 w-64 bg-slate-800 rounded-lg" />
          <div className="h-4 w-96 bg-slate-800/60 rounded-md" />
        </div>
        <div className="flex gap-3">
          <div className="h-12 w-24 bg-slate-800 rounded-xl" />
          <div className="h-12 w-24 bg-slate-800 rounded-xl" />
          <div className="h-12 w-24 bg-slate-800 rounded-xl" />
          <div className="h-12 w-32 bg-indigo-600/40 rounded-xl" />
        </div>
      </div>

      {/* Filter Bar Skeleton */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
        <div className="h-9 w-full md:w-80 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-9 w-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>

      {/* Table Skeleton */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="space-y-4">
          <div className="h-8 w-full bg-slate-100 dark:bg-slate-900 rounded-lg" />
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex justify-between items-center py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-5 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-5 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded-full" />
              <div className="flex gap-2">
                <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
