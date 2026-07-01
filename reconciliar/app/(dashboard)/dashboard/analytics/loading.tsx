function SkeletonCard() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
      <div className="flex items-start justify-between">
        <div className="h-10 w-10 animate-pulse rounded-xl bg-brand/10" />
        <div className="h-8 w-16 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="mt-4 h-4 w-20 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-8 w-28 animate-pulse rounded bg-muted" />
    </div>
  );
}

function SkeletonChart({ height = 320 }: { height?: number }) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
      style={{ height: `${height}px` }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
      <div className="p-6">
        <div className="h-5 w-32 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-3 w-48 animate-pulse rounded bg-muted" />
      </div>
      <div className="flex items-end gap-2 px-6 pb-6" style={{ height: `${height - 100}px` }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-lg bg-gradient-to-t from-brand/15 to-brand/5"
            style={{ height: `${30 + ((i * 23) % 60)}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function AnalyticsLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 animate-pulse rounded-xl bg-gradient-to-br from-brand to-brand-strong" />
        <div>
          <div className="h-7 w-32 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-4 w-56 animate-pulse rounded bg-muted" />
        </div>
      </div>

      {/* Hero KPI */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand via-brand to-brand-strong p-8">
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="h-6 w-28 animate-pulse rounded-full bg-white/20" />
            <div className="mt-4 h-14 w-56 animate-pulse rounded bg-white/20" />
            <div className="mt-4 h-8 w-40 animate-pulse rounded-full bg-white/15" />
          </div>
          <div className="w-full max-w-xs">
            <div className="h-3 w-20 animate-pulse rounded bg-white/20" />
            <div className="mt-2 h-12 w-full animate-pulse rounded bg-white/10" />
          </div>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SkeletonChart height={380} />
        </div>
        <SkeletonChart height={380} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SkeletonChart height={280} />
        <SkeletonChart height={280} />
        <SkeletonChart height={280} />
      </div>
    </div>
  );
}
