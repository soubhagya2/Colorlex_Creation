import React from 'react';

/**
 * Base shimmering grey placeholder block.
 * Uses GPU-composited CSS transform sweep defined in src/index.css.
 */
export function Skeleton({ className = '', variant = 'dark', style }) {
  const baseClass = variant === 'light' ? 'skeleton-light' : 'skeleton';
  return (
    <div
      aria-hidden="true"
      style={style}
      className={`${baseClass} rounded-lg ${className}`}
    />
  );
}

/**
 * Product card skeleton matching exact dimensions of Home (best sellers) and Catalog cards.
 * Displays grey image, title, description, price, and button placeholders.
 */
export function ProductCardSkeleton({ variant = 'catalog' }) {
  if (variant === 'home') {
    return (
      <div
        aria-hidden="true"
        className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-900/70 p-2 shadow-lg shadow-slate-950/40 sm:rounded-2xl sm:p-4"
      >
        <div>
          {/* Image placeholder */}
          <Skeleton className="mb-2 aspect-[4/3] w-full rounded-lg sm:mb-4 sm:rounded-xl" />

          {/* Title placeholder */}
          <Skeleton className="h-3.5 w-4/5 rounded-md sm:h-5" />
          <Skeleton className="mt-1.5 h-3.5 w-1/2 rounded-md sm:hidden" />

          {/* Description placeholder (desktop) */}
          <div className="mt-2 hidden space-y-1.5 sm:block">
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-3 w-3/4 rounded" />
          </div>
        </div>

        {/* Price & button placeholders */}
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2 sm:mt-4 sm:pt-3">
          <div className="min-w-0 space-y-1">
            <Skeleton className="h-2 w-8 rounded sm:h-2.5 sm:w-10" />
            <Skeleton className="h-4 w-12 rounded-md sm:h-6 sm:w-16" />
          </div>
          <Skeleton className="h-6 w-16 shrink-0 rounded-lg sm:h-8 sm:w-24 sm:rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/70 shadow-lg shadow-slate-950/40"
    >
      {/* Image placeholder with subtle badge slots */}
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden">
        <Skeleton className="h-full w-full rounded-none" />
        <Skeleton className="absolute left-2 top-2 hidden h-4 w-20 rounded-lg bg-slate-900/40 sm:block" />
      </div>

      {/* Content placeholder */}
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {/* Title */}
        <Skeleton className="h-4 w-4/5 rounded-md sm:h-[18px]" />
        <Skeleton className="h-3.5 w-1/2 rounded-md sm:hidden" />

        {/* Description (sm+) */}
        <div className="hidden flex-1 space-y-1.5 pt-0.5 sm:block">
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-3 w-2/3 rounded" />
        </div>

        {/* Size chips (sm+) */}
        <div className="hidden flex-wrap gap-1 pt-0.5 sm:flex">
          <Skeleton className="h-4 w-12 rounded" />
          <Skeleton className="h-4 w-14 rounded" />
          <Skeleton className="h-4 w-11 rounded" />
        </div>

        {/* Price & action button */}
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-800/80 pt-2.5">
          <div className="space-y-1.5">
            <Skeleton className="h-2.5 w-16 rounded" />
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-5 w-14 rounded-md sm:h-[22px] sm:w-16" />
              <Skeleton className="hidden h-4 w-16 rounded sm:block" />
            </div>
          </div>
          <Skeleton className="h-8 w-8 shrink-0 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/**
 * Light-surface category circle strip skeleton matching Home.jsx.
 */
export function CategoryStripSkeleton({ count = 6 }) {
  return (
    <div
      role="status"
      aria-label="Loading categories"
      className="flex items-start gap-3 overflow-x-auto px-1 py-1 scrollbar-hide sm:gap-4 md:mx-0 md:items-center md:justify-between md:overflow-visible md:px-0"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 sm:w-auto sm:min-w-[88px] sm:gap-2"
        >
          <Skeleton
            variant="light"
            className="h-16 w-16 rounded-full sm:h-24 sm:w-24"
          />
          <Skeleton
            variant="light"
            className="h-3 w-12 rounded-md sm:h-4 sm:w-16"
          />
        </div>
      ))}
      <div className="flex shrink-0 items-center self-start pr-1 pt-4 sm:pt-6 md:self-center md:pt-0">
        <Skeleton
          variant="light"
          className="h-8 w-20 rounded-full sm:h-10 sm:w-24"
        />
      </div>
    </div>
  );
}

/**
 * Full ProductDetail skeleton matching image gallery, thumbnails, specs, and configurator.
 */
export function ProductDetailSkeleton({ sectionClass = 'mx-3 sm:mx-6 lg:mx-8' }) {
  return (
    <div
      role="status"
      aria-label="Loading product details"
      className="space-y-6 pb-8 pt-6 sm:space-y-8 sm:pt-8"
    >
      {/* Breadcrumb */}
      <div className={`${sectionClass} flex items-center gap-2`}>
        <Skeleton className="h-3.5 w-10 rounded" />
        <Skeleton className="h-3.5 w-3 rounded" />
        <Skeleton className="h-3.5 w-14 rounded" />
        <Skeleton className="h-3.5 w-3 rounded" />
        <Skeleton className="h-3.5 w-36 rounded" />
      </div>

      {/* Main 12-col configurator grid */}
      <section className={`${sectionClass} grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10`}>
        {/* Left: image gallery, thumbnails, specs & trust badges */}
        <div className="space-y-5 sm:space-y-6 lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/70 shadow-2xl">
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
          </div>

          <div className="space-y-2">
            <Skeleton className="h-3 w-24 rounded" />
            <div className="grid grid-cols-4 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[4/3] w-full rounded-xl" />
              ))}
            </div>
          </div>

          {/* Desktop specs panel */}
          <div className="hidden space-y-3 rounded-3xl border border-slate-800/90 bg-slate-900/70 p-4 shadow-xl sm:p-5 lg:block">
            <Skeleton className="h-4 w-44 rounded" />
            <div className="divide-y divide-slate-800/80">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex justify-between gap-3 py-2.5">
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="h-3 w-40 rounded" />
                </div>
              ))}
            </div>
          </div>

          {/* Desktop trust badges */}
          <div className="hidden grid-cols-2 gap-3 lg:grid">
            <Skeleton className="h-11 rounded-xl border border-slate-800/80" />
            <Skeleton className="h-11 rounded-xl border border-slate-800/80" />
          </div>
        </div>

        {/* Right: title, description & configurator card */}
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-7">
          <div className="space-y-2.5">
            <Skeleton className="h-8 w-4/5 rounded-xl sm:h-10" />
            <Skeleton className="h-3.5 w-full rounded" />
            <Skeleton className="h-3.5 w-5/6 rounded" />
          </div>

          <div className="space-y-5 rounded-3xl border border-slate-800/90 bg-slate-900/70 p-4 shadow-xl sm:p-6">
            {/* Live price header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
              <div className="space-y-1.5">
                <Skeleton className="h-2.5 w-24 rounded" />
                <div className="flex items-baseline gap-2">
                  <Skeleton className="h-8 w-24 rounded-lg sm:h-9 sm:w-28" />
                  <Skeleton className="h-3.5 w-20 rounded" />
                </div>
              </div>
              <Skeleton className="h-7 w-36 rounded-full" />
            </div>

            {/* Size pills */}
            <div className="space-y-2">
              <Skeleton className="h-3 w-12 rounded" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-9 w-36 rounded-xl" />
                <Skeleton className="h-9 w-32 rounded-xl" />
                <Skeleton className="h-9 w-40 rounded-xl" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>

            {/* Material pills */}
            <div className="space-y-2">
              <Skeleton className="h-3 w-20 rounded" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-9 w-40 rounded-xl" />
                <Skeleton className="h-9 w-36 rounded-xl" />
                <Skeleton className="h-9 w-32 rounded-xl" />
              </div>
            </div>

            {/* Finish pills */}
            <div className="space-y-2">
              <Skeleton className="h-3 w-14 rounded" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-9 w-44 rounded-xl" />
                <Skeleton className="h-9 w-40 rounded-xl" />
              </div>
            </div>

            {/* Quantity & delivery speed */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Skeleton className="h-3 w-20 rounded" />
                <div className="flex flex-wrap items-center gap-2">
                  <Skeleton className="h-9 w-32 rounded-xl" />
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <Skeleton className="h-8 w-8 rounded-lg" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-28 rounded" />
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-9 w-28 rounded-xl" />
                  <Skeleton className="h-9 w-28 rounded-xl" />
                </div>
              </div>
            </div>

            {/* Design & note */}
            <div className="space-y-3 border-t border-slate-800/80 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-9 w-48 rounded-xl" />
              </div>
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>

            {/* Primary & secondary action buttons */}
            <div className="space-y-2.5 pt-1">
              <Skeleton className="h-12 w-full rounded-2xl" />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * Reusable KPI stats card row skeleton.
 */
export function KpiCardsSkeleton({ count = 4, className = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' }) {
  return (
    <div aria-hidden="true" className={`grid gap-5 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-3 w-28 rounded" />
              <Skeleton className="h-8 w-24 rounded-lg" />
              <Skeleton className="h-3 w-32 rounded" />
            </div>
            <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Executive Admin Dashboard skeleton covering header, KPI stats, charts, and tables.
 */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard analytics" className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56 rounded-lg" />
          <Skeleton className="h-3.5 w-80 max-w-full rounded" />
        </div>
        <Skeleton className="h-7 w-36 rounded-full" />
      </div>

      {/* 4 Statistics KPI Cards */}
      <KpiCardsSkeleton count={4} />

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* AreaChart skeleton */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 lg:col-span-2">
          <div className="mb-6 space-y-2">
            <Skeleton className="h-5 w-48 rounded" />
            <Skeleton className="h-3 w-36 rounded" />
          </div>
          <div className="flex h-72 flex-col justify-between gap-3">
            <div className="flex flex-1 items-end gap-3 border-b border-l border-slate-800/80 px-4 pb-2 pt-4">
              {[42, 62, 48, 78, 56, 88, 66, 94, 72, 82].map((pct, idx) => (
                <Skeleton
                  key={idx}
                  className="flex-1 rounded-t-md"
                  style={{ height: `${pct}%` }}
                />
              ))}
            </div>
            <div className="flex justify-between px-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-3 w-10 rounded" />
              ))}
            </div>
          </div>
        </div>

        {/* PieChart / Donut skeleton */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
          <div className="space-y-2">
            <Skeleton className="h-5 w-48 rounded" />
            <Skeleton className="h-3 w-40 rounded" />
          </div>
          <div className="my-2 flex h-56 items-center justify-center">
            <div className="relative h-36 w-36">
              <Skeleton className="h-full w-full rounded-full" />
              <div className="absolute inset-7 rounded-full bg-slate-950" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 p-2"
              >
                <Skeleton className="h-2.5 w-2.5 shrink-0 rounded-full" />
                <Skeleton className="h-3 flex-1 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tables / Ranked Lists Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Selling Items */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
          <Skeleton className="mb-4 h-5 w-48 rounded" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-3/5 rounded" />
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Skeleton className="h-3.5 w-16 rounded" />
                  <Skeleton className="h-2.5 w-12 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Print Orders */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
          <Skeleton className="mb-4 h-5 w-44 rounded" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3"
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-3 w-32 rounded" />
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-4 w-14 rounded" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Full Admin shell skeleton used during auth verification in AdminLayout.
 */
export function AdminShellSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading ColorLex Admin Console"
      className="flex min-h-screen bg-slate-950 text-slate-100"
    >
      {/* Sidebar */}
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col justify-between border-r border-slate-800 bg-slate-900 md:flex">
        <div>
          <div className="border-b border-slate-800 px-4 py-5">
            <Skeleton className="h-12 w-36 rounded-xl" />
          </div>
          <div className="mx-4 my-4 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="space-y-1.5">
              <Skeleton className="h-2.5 w-16 rounded" />
              <Skeleton className="h-3.5 w-24 rounded" />
            </div>
            <Skeleton className="h-5 w-16 rounded" />
          </div>
          <div className="space-y-2 px-3">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 px-3.5 py-2">
                <Skeleton className="h-4 w-4 shrink-0 rounded" />
                <Skeleton className="h-3.5 w-32 rounded" />
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-800 p-4">
          <Skeleton className="h-4 w-36 rounded" />
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-800/80 bg-slate-900/90 px-6">
          <Skeleton className="h-8 w-80 max-w-full rounded-xl" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-8 w-32 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </header>
        <main className="flex-1 p-6 md:p-8">
          <DashboardSkeleton />
        </main>
      </div>
    </div>
  );
}

/**
 * Reusable table skeleton rows (`<tbody>` children) for Admin tables.
 * Column kinds: 'product' | 'avatar' | 'stack' | 'text' | 'price' | 'badge' | 'select' | 'actions' | 'review'
 */
export function TableRowsSkeleton({ rows = 6, columns = [] }) {
  return Array.from({ length: rows }).map((_, rowIdx) => (
    <tr key={rowIdx} aria-hidden="true">
      {columns.map((col, colIdx) => (
        <td key={colIdx} className="p-4 align-middle">
          {col === 'product' && (
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36 rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>
            </div>
          )}
          {col === 'avatar' && (
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-28 rounded" />
                <Skeleton className="h-2.5 w-16 rounded" />
              </div>
            </div>
          )}
          {col === 'stack' && (
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-3 w-20 rounded" />
            </div>
          )}
          {col === 'text' && <Skeleton className="h-3.5 w-24 rounded" />}
          {col === 'price' && (
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-16 rounded" />
              <Skeleton className="h-2.5 w-20 rounded" />
            </div>
          )}
          {col === 'badge' && <Skeleton className="h-6 w-20 rounded-full" />}
          {col === 'select' && <Skeleton className="h-8 w-28 rounded-lg" />}
          {col === 'review' && (
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-3 w-full max-w-[260px] rounded" />
              <Skeleton className="h-3 w-3/5 max-w-[180px] rounded" />
            </div>
          )}
          {col === 'actions' && (
            <div className="flex items-center justify-end gap-2">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
          )}
        </td>
      ))}
    </tr>
  ));
}

/**
 * Grid of skeleton cards for AdminCategories and AdminCoupons.
 */
export function CardGridSkeleton({ count = 6, variant = 'category' }) {
  if (variant === 'coupon') {
    return Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        aria-hidden="true"
        className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/70 p-5"
      >
        <div>
          <div className="mb-3 flex items-center justify-between">
            <Skeleton className="h-8 w-28 rounded-xl" />
            <Skeleton className="h-5 w-16 rounded" />
          </div>
          <Skeleton className="my-3 h-7 w-32 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-36 rounded" />
            <Skeleton className="h-3 w-32 rounded" />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2 border-t border-slate-800/80 pt-3">
          <Skeleton className="h-7 w-7 rounded-lg" />
          <Skeleton className="h-7 w-7 rounded-lg" />
        </div>
      </div>
    ));
  }

  return Array.from({ length: count }).map((_, i) => (
    <div
      key={i}
      aria-hidden="true"
      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/70"
    >
      <div>
        <Skeleton className="h-36 w-full rounded-none" />
        <div className="space-y-2 p-5">
          <Skeleton className="h-5 w-2/3 rounded" />
          <Skeleton className="h-3 w-1/3 rounded" />
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-3 w-4/5 rounded" />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-800/80 bg-slate-900/40 px-5 py-3">
        <Skeleton className="h-4 w-24 rounded" />
        <div className="flex gap-2">
          <Skeleton className="h-7 w-7 rounded-lg" />
          <Skeleton className="h-7 w-7 rounded-lg" />
        </div>
      </div>
    </div>
  ));
}

/**
 * Customer Account order history skeleton matching Account.jsx timeline cards.
 */
export function AccountOrdersSkeleton({ count = 2 }) {
  return (
    <div role="status" aria-label="Loading your orders" className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-sm"
        >
          <div className="flex flex-col justify-between gap-2 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-3 w-36 rounded" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-5 w-20 rounded" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <Skeleton className="mb-3 h-3 w-40 rounded" />
            <div className="flex items-center justify-between gap-2">
              {Array.from({ length: 5 }).map((_, s) => (
                <div key={s} className="flex items-center gap-1.5">
                  <Skeleton className="h-5 w-5 rounded-full" />
                  <Skeleton className="hidden h-3 w-16 rounded sm:block" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-44 rounded" />
                <Skeleton className="h-3 w-56 rounded" />
              </div>
              <Skeleton className="h-3.5 w-14 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * TrackOrder result skeleton matching header + 5-step tracker + shipment/items split.
 */
export function TrackOrderSkeleton() {
  return (
    <div role="status" aria-label="Tracking order" className="mx-auto max-w-4xl space-y-5">
      <div className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Skeleton className="h-6 w-32 rounded-lg" />
            <Skeleton className="h-7 w-7 rounded-lg" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-3.5 w-32 rounded" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-20 rounded-lg" />
            <Skeleton className="h-6 w-16 rounded-lg" />
          </div>
        </div>
        <div className="grid grid-cols-5 gap-2 py-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <Skeleton className="h-3 w-14 rounded" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex justify-between gap-2">
              <Skeleton className="h-3 w-20 rounded" />
              <Skeleton className="h-3 w-28 rounded" />
            </div>
          ))}
          <div className="space-y-2 pt-3">
            <Skeleton className="h-9 w-full rounded-xl" />
            <Skeleton className="h-9 w-full rounded-xl" />
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-3">
          <div className="flex justify-between">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-3 w-24 rounded" />
          </div>
          <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/70">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-36 rounded" />
                    <Skeleton className="h-2.5 w-44 rounded" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16 rounded" />
              </div>
            ))}
          </div>
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-4 w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ProofApproval page skeleton.
 */
export function ProofApprovalSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading design proof"
      className="mx-auto max-w-4xl space-y-8 px-4 py-10 md:px-8"
    >
      <Skeleton className="h-4 w-36 rounded" />
      <div className="glass-card space-y-6 rounded-3xl p-6 md:p-8">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-7 w-64 rounded-lg" />
            <Skeleton className="h-3 w-24 rounded" />
          </div>
          <Skeleton className="h-7 w-36 rounded-full" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-80 w-full rounded-2xl sm:h-96" />
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-4">
            <Skeleton className="h-3.5 w-40 rounded" />
            <Skeleton className="h-3 w-full rounded" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-6 sm:grid-cols-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/**
 * Compact 3-row skeleton for Navbar live search dropdown.
 */
export function SearchDropdownSkeleton({ rows = 3 }) {
  return (
    <div role="status" aria-label="Searching products" className="space-y-1.5 p-1">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl p-2">
          <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-3/4 rounded" />
            <Skeleton className="h-2.5 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * FAQ list skeleton.
 */
export function FaqSkeleton({ count = 4 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} aria-hidden="true" className="glass-card space-y-2.5 rounded-2xl p-6">
      <div className="flex items-center gap-2.5">
        <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
        <Skeleton className="h-4 w-3/4 rounded" />
      </div>
      <div className="space-y-1.5 pl-7">
        <Skeleton className="h-3 w-full rounded" />
        <Skeleton className="h-3 w-5/6 rounded" />
      </div>
    </div>
  ));
}

/**
 * AdminDesignQueue split layout skeleton.
 */
export function DesignQueueSkeleton() {
  return (
    <div role="status" aria-label="Loading design requests" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-1">
        <Skeleton className="h-3.5 w-48 rounded" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="h-4 w-16 rounded" />
            </div>
            <Skeleton className="h-4 w-4/5 rounded" />
            <Skeleton className="h-3 w-full rounded" />
          </div>
        ))}
      </div>
      <div className="space-y-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-6 lg:col-span-2">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-24 rounded" />
            <Skeleton className="h-6 w-56 rounded" />
            <Skeleton className="h-3 w-40 rounded" />
          </div>
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </div>
  );
}

/**
 * AdminCMS page skeleton.
 */
export function CmsSkeleton() {
  return (
    <div role="status" aria-label="Loading CMS configuration" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 rounded-lg" />
          <Skeleton className="h-3.5 w-80 max-w-full rounded" />
        </div>
        <Skeleton className="h-10 w-44 rounded-xl" />
      </div>
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
        <Skeleton className="h-4 w-56 rounded" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-48 rounded-xl" />
        </div>
      </div>
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-56 rounded" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    </div>
  );
}

/**
 * AdminReports page skeleton.
 */
export function ReportsSkeleton() {
  return (
    <div role="status" aria-label="Loading sales reports" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 rounded-lg" />
          <Skeleton className="h-3.5 w-80 max-w-full rounded" />
        </div>
        <Skeleton className="h-10 w-48 rounded-xl" />
      </div>
      <KpiCardsSkeleton count={3} className="grid-cols-1 sm:grid-cols-3" />
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
        <Skeleton className="h-5 w-32 rounded" />
        <Skeleton className="h-3 w-96 max-w-full rounded" />
        <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-48 rounded" />
              <Skeleton className="h-3 w-72 max-w-full rounded" />
            </div>
          </div>
          <Skeleton className="h-9 w-32 shrink-0 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
