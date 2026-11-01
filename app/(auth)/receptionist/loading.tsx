export default function ReceptionistLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Title & Stats Bar Skeleton */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-4 w-96 bg-slate-200 dark:bg-slate-800 rounded-md" />
        </div>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          ))}
        </div>
      </div>

      {/* Filter Bar Skeleton */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
        <div className="h-9 w-full lg:w-72 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="flex gap-2">
          <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        </div>
      </div>

      {/* Room Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 h-44 flex flex-col justify-between"
          >
            <div className="flex justify-between items-start">
              <div className="space-y-1.5">
                <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-3 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
              <div className="h-6 w-6 bg-slate-200 dark:bg-slate-800 rounded-md" />
            </div>
            <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-800 pt-2">
              <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-full" />
              <div className="h-3 w-14 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
