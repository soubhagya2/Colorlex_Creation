import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Check,
  ZoomIn,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import OptimizedImage from './OptimizedImage';

const isSameDesign = (a, b) => {
  if (!a || !b) return false;
  if (a._id && b._id && String(a._id) === String(b._id)) return true;
  return Boolean(a.imageUrl && b.imageUrl && a.imageUrl === b.imageUrl);
};

/**
 * Compact small-size Trending Reference Designs picker rendered inside Design / Artwork.
 * Returns null when no active trending designs are uploaded from admin.
 */
export default function TrendingDesignsSection({
  designs = [],
  selectedSize = '',
  selectedDesign = null,
  onSelectDesign
}) {
  const [sizeFilter, setSizeFilter] = useState('all'); // 'all' | 'matching'
  const [previewIdx, setPreviewIdx] = useState(null);

  const activeDesigns = useMemo(() => {
    const list = (Array.isArray(designs) ? designs : []).filter(
      (d) => d && d.isActive !== false && d.imageUrl
    );
    return [...list].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  }, [designs]);

  const hasAnySizeTags = useMemo(
    () =>
      activeDesigns.some(
        (d) => Array.isArray(d.recommendedSizes) && d.recommendedSizes.length > 0
      ),
    [activeDesigns]
  );

  const matchingDesigns = useMemo(() => {
    if (!selectedSize) return activeDesigns;
    return activeDesigns.filter(
      (d) =>
        !Array.isArray(d.recommendedSizes) ||
        d.recommendedSizes.length === 0 ||
        d.recommendedSizes.includes(selectedSize)
    );
  }, [activeDesigns, selectedSize]);

  const exactMatchCount = useMemo(() => {
    if (!selectedSize) return 0;
    return activeDesigns.filter(
      (d) =>
        Array.isArray(d.recommendedSizes) && d.recommendedSizes.includes(selectedSize)
    ).length;
  }, [activeDesigns, selectedSize]);

  useEffect(() => {
    if (sizeFilter === 'matching' && exactMatchCount === 0) {
      setSizeFilter('all');
    }
  }, [selectedSize, exactMatchCount, sizeFilter]);

  const displayedDesigns = useMemo(() => {
    const base =
      sizeFilter === 'matching' && selectedSize ? matchingDesigns : activeDesigns;

    if (!selectedSize) return base;
    return [...base].sort((a, b) => {
      const aExact = a.recommendedSizes?.includes(selectedSize) ? 1 : 0;
      const bExact = b.recommendedSizes?.includes(selectedSize) ? 1 : 0;
      return bExact - aExact;
    });
  }, [activeDesigns, matchingDesigns, sizeFilter, selectedSize]);

  useEffect(() => {
    if (previewIdx === null) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPreviewIdx(null);
      } else if (e.key === 'ArrowLeft') {
        setPreviewIdx((idx) =>
          idx === null ? null : (idx - 1 + displayedDesigns.length) % displayedDesigns.length
        );
      } else if (e.key === 'ArrowRight') {
        setPreviewIdx((idx) =>
          idx === null ? null : (idx + 1) % displayedDesigns.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewIdx, displayedDesigns.length]);

  // If no trending images uploaded from admin side, show nothing.
  if (activeDesigns.length === 0) {
    return null;
  }

  const previewDesign =
    previewIdx !== null && displayedDesigns[previewIdx]
      ? displayedDesigns[previewIdx]
      : null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-800/90 bg-slate-950/60 p-3">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Flame className="h-3.5 w-3.5 text-amber-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Trending Designs
          </span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
            {activeDesigns.length}
          </span>
          <span className="hidden text-[10px] text-slate-400 sm:inline">
            • Tap to add as reference
          </span>
        </div>

        {hasAnySizeTags && selectedSize && exactMatchCount > 0 && (
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setSizeFilter('all')}
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                sizeFilter === 'all'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setSizeFilter('matching')}
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                sizeFilter === 'matching'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              For {selectedSize}
            </button>
          </div>
        )}
      </div>

      {/* Selected Reference Pill */}
      {selectedDesign && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-purple-500/40 bg-purple-600/15 px-2.5 py-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <OptimizedImage
              src={selectedDesign.imageUrl}
              alt={selectedDesign.title || 'Selected trending design'}
              width={36}
              height={36}
              maxWidth={120}
              widths={[72, 120]}
              sizes="36px"
              className="h-9 w-9 shrink-0 rounded-lg border border-purple-500/40 bg-gray-300 object-contain"
            />
            <div className="min-w-0">
              <span className="block truncate text-[11px] font-bold text-white">
                {selectedDesign.title || 'Trending Design Reference'}
              </span>
              <span className="block text-[10px] font-medium text-purple-300">
                Reference added{selectedSize ? ` • ${selectedSize}` : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectDesign?.(null)}
            title="Remove reference design"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
          >
            <X className="h-3 w-3" />
            <span>Remove</span>
          </button>
        </div>
      )}

      {/* Small-Size Trending Design Thumbnails Grid */}
      <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-6">
        {displayedDesigns.map((design, idx) => {
          const selected = isSameDesign(design, selectedDesign);
          const isExactSizeMatch =
            Boolean(selectedSize) &&
            Array.isArray(design.recommendedSizes) &&
            design.recommendedSizes.includes(selectedSize);

          return (
            <div key={design._id || `${design.imageUrl}-${idx}`} className="group flex flex-col">
              <div
                className={`relative aspect-square w-full overflow-hidden rounded-xl border-2 bg-gray-300 transition-all ${
                  selected
                    ? 'border-purple-500 ring-2 ring-purple-500/35'
                    : 'border-slate-700 hover:border-amber-400/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectDesign?.(selected ? null : design)}
                  title={
                    design.title
                      ? `${selected ? 'Remove' : 'Use'} "${design.title}" as reference`
                      : `${selected ? 'Remove' : 'Use'} trending design #${idx + 1} as reference`
                  }
                  className="flex h-full w-full items-center justify-center focus:outline-none"
                >
                  <OptimizedImage
                    src={design.imageUrl}
                    alt={design.title || `Trending design ${idx + 1}`}
                    width={160}
                    height={160}
                    maxWidth={240}
                    widths={[120, 240]}
                    sizes="96px"
                    deferUntilVisible
                    className="h-full w-full object-contain"
                  />
                </button>

                {/* Top-left selected check */}
                {selected && (
                  <span className="pointer-events-none absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-purple-600 text-white shadow">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}

                {/* Top-right quick zoom button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreviewIdx(idx);
                  }}
                  title="Zoom preview"
                  aria-label={`Zoom ${design.title || `trending design ${idx + 1}`}`}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-md bg-slate-950/80 text-white opacity-90 transition hover:bg-purple-600 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>

                {/* Bottom-left size-match or custom tag */}
                {isExactSizeMatch ? (
                  <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-emerald-500/95 px-1 py-0.5 text-[8px] font-black uppercase leading-none text-slate-950">
                    Fit
                  </span>
                ) : design.tag ? (
                  <span className="pointer-events-none absolute bottom-1 left-1 max-w-[85%] truncate rounded bg-amber-500/90 px-1 py-0.5 text-[8px] font-black uppercase leading-none text-slate-950">
                    {design.tag}
                  </span>
                ) : null}
              </div>

              {design.title && (
                <span
                  onClick={() => onSelectDesign?.(selected ? null : design)}
                  className={`mt-1 cursor-pointer truncate text-center text-[10px] font-semibold ${
                    selected ? 'text-purple-300' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {design.title}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Lightbox Modal for Inspecting Trending Design */}
      {previewDesign && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewIdx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-md sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
                  <h3 className="truncate text-sm font-bold text-white sm:text-base">
                    {previewDesign.title || `Trending Design #${previewIdx + 1}`}
                  </h3>
                  {previewDesign.tag && (
                    <span className="rounded-md border border-amber-500/30 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      {previewDesign.tag}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {previewDesign.recommendedSizes?.length > 0
                    ? `Best for sizes: ${previewDesign.recommendedSizes.join(', ')}`
                    : 'Compatible with all product sizes'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewIdx(null)}
                aria-label="Close preview"
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex items-center justify-center bg-gray-300 p-3 sm:p-5">
              <OptimizedImage
                src={previewDesign.imageUrl}
                alt={previewDesign.title || 'Trending design preview'}
                width={800}
                height={600}
                maxWidth={1200}
                widths={[640, 1024, 1200]}
                sizes="90vw"
                priority
                className="max-h-[60vh] w-auto rounded-xl object-contain"
              />

              {displayedDesigns.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous design"
                    onClick={() =>
                      setPreviewIdx(
                        (previewIdx - 1 + displayedDesigns.length) % displayedDesigns.length
                      )
                    }
                    className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 text-white shadow-lg transition hover:border-purple-500 hover:bg-purple-600"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next design"
                    onClick={() =>
                      setPreviewIdx((previewIdx + 1) % displayedDesigns.length)
                    }
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 text-white shadow-lg transition hover:border-purple-500 hover:bg-purple-600"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-4 py-3.5 sm:px-6">
              <span className="text-xs text-slate-400">
                {previewIdx + 1} of {displayedDesigns.length}
                {selectedSize ? ` • Size: ${selectedSize}` : ''}
              </span>

              {isSameDesign(previewDesign, selectedDesign) ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectDesign?.(null);
                    setPreviewIdx(null);
                  }}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-500/25"
                >
                  Remove Reference
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSelectDesign?.(previewDesign);
                    setPreviewIdx(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-500 hover:to-indigo-500"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    Use as Reference{selectedSize ? ` for ${selectedSize}` : ''}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
