import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  X,
  ArrowUp,
  ArrowDown,
  Link2,
  Loader2,
  Cloud,
  Image as ImageIcon,
  Eye,
  EyeOff,
  ImagePlus,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { uploadImagesToCloudinary } from '../../services/api';
import OptimizedImage from '../OptimizedImage';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif'
];

const formatFilenameTitle = (filename = '') => {
  const base = filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  if (!base) return '';
  return base.replace(/\b\w/g, (ch) => ch.toUpperCase());
};

/**
 * Full admin manager for per-product Reference Images displayed in Real Customer Displays.
 * Supports multi-image Cloudinary uploads, URL paste, title/tag editing,
 * size-compatibility tagging, visibility toggle, reordering, and deletion.
 */
export default function ProductTrendingDesignsUpload({
  designs = [],
  availableSizes = [],
  onChange,
  onUploadingChange,
  folder = 'trending-designs'
}) {
  const fileInputRef = useRef(null);
  const activePreviewsRef = useRef(new Set());
  const [uploadingItems, setUploadingItems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState('');

  useEffect(() => {
    onUploadingChange?.(uploadingItems.length > 0);
  }, [uploadingItems.length, onUploadingChange]);

  useEffect(() => {
    return () => {
      onUploadingChange?.(false);
    };
  }, [onUploadingChange]);

  useEffect(() => {
    const previews = activePreviewsRef.current;
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
      previews.clear();
    };
  }, []);

  const isCloudinaryUrl = (url) =>
    typeof url === 'string' && url.includes('res.cloudinary.com');

  const handleFilesSelected = async (fileList) => {
    const rawFiles = Array.from(fileList || []);
    if (rawFiles.length === 0) return;

    const validFiles = [];
    for (const file of rawFiles) {
      const extValid = /\.(jpe?g|jfif|png|webp|gif|svg|avif)$/i.test(file.name);
      const typeValid = ACCEPTED_TYPES.includes(file.type) || extValid;

      if (!typeValid) {
        toast.error(`Unsupported file: ${file.name}`, {
          description: 'Please upload JPG, PNG, WEBP, GIF, SVG, or AVIF images.'
        });
        continue;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        toast.error(`File too large: ${file.name}`, {
          description: 'Maximum size per image is 10 MB.'
        });
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    const pending = validFiles.map((file, index) => {
      const previewUrl = URL.createObjectURL(file);
      activePreviewsRef.current.add(previewUrl);
      return {
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        suggestedTitle: formatFilenameTitle(file.name),
        previewUrl,
        file
      };
    });

    setUploadingItems((prev) => [
      ...prev,
      ...pending.map(({ id, name, previewUrl }) => ({ id, name, previewUrl }))
    ]);

    const toastId = toast.loading(
      `Uploading ${pending.length} reference image${pending.length > 1 ? 's' : ''} to Cloudinary...`
    );

    let successCount = 0;
    let failCount = 0;
    let lastError = '';

    await Promise.all(
      pending.map(async (item) => {
        try {
          const res = await uploadImagesToCloudinary([item.file], folder);
          const uploadedUrls = res?.urls?.length
            ? res.urls
            : res?.fileUrl
            ? [res.fileUrl]
            : [];

          if (uploadedUrls.length > 0) {
            successCount += uploadedUrls.length;
            onChange((prev) => {
              const current = Array.isArray(prev) ? prev : [];
              const next = [...current];
              uploadedUrls.forEach((url) => {
                if (!next.some((d) => d.imageUrl === url)) {
                  next.push({
                    title: item.suggestedTitle,
                    imageUrl: url,
                    tag: '',
                    recommendedSizes: [],
                    isActive: true,
                    displayOrder: next.length
                  });
                }
              });
              return next;
            });
          } else {
            failCount += 1;
            lastError = 'No image URL returned from server';
          }
        } catch (err) {
          failCount += 1;
          lastError = err.message || 'Upload failed';
        } finally {
          URL.revokeObjectURL(item.previewUrl);
          activePreviewsRef.current.delete(item.previewUrl);
          setUploadingItems((prev) => prev.filter((u) => u.id !== item.id));
        }
      })
    );

    if (successCount > 0 && failCount === 0) {
      toast.success(
        `${successCount} reference image${successCount > 1 ? 's' : ''} uploaded`,
        {
          id: toastId,
          description: 'Edit titles, tags, or sizes, then click Save Product Details.'
        }
      );
    } else if (successCount > 0 && failCount > 0) {
      toast.warning(
        `Uploaded ${successCount} reference image${successCount > 1 ? 's' : ''}, ${failCount} failed`,
        { id: toastId, description: lastError }
      );
    } else {
      toast.error('Reference image upload failed', {
        id: toastId,
        description: lastError || 'Please verify Cloudinary settings and try again.'
      });
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;

    if (!/^https?:\/\/.+/i.test(trimmed) && !trimmed.startsWith('/')) {
      toast.error('Invalid image URL', {
        description: 'Enter a valid URL starting with https://, http://, or /'
      });
      return;
    }

    if (designs.some((d) => d.imageUrl === trimmed)) {
      toast.info('This reference image is already added');
      setUrlInput('');
      return;
    }

    onChange((prev) => {
      const current = Array.isArray(prev) ? prev : [];
      return [
        ...current,
        {
          title: '',
          imageUrl: trimmed,
          tag: '',
          recommendedSizes: [],
          isActive: true,
          displayOrder: current.length
        }
      ];
    });
    setUrlInput('');
    toast.success('Reference image URL added');
  };

  const updateDesign = (idx, patch) => {
    onChange((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const toggleRecommendedSize = (idx, sizeName) => {
    onChange((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const current = Array.isArray(item.recommendedSizes) ? item.recommendedSizes : [];
        const exists = current.includes(sizeName);
        return {
          ...item,
          recommendedSizes: exists
            ? current.filter((s) => s !== sizeName)
            : [...current, sizeName]
        };
      })
    );
  };

  const moveDesign = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= designs.length) return;
    onChange((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return next.map((item, i) => ({ ...item, displayOrder: i }));
    });
  };

  const removeDesign = (idx) => {
    onChange((prev) => prev.filter((_, i) => i !== idx));
  };

  const sizeOptions = (availableSizes || [])
    .map((s) => s?.name?.trim())
    .filter(Boolean);

  const visibleCount = designs.filter((d) => d?.isActive !== false && d?.imageUrl).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Reference Images ({designs.length})</span>
            {designs.length > 0 && (
              <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold normal-case text-emerald-300">
                {visibleCount} visible
              </span>
            )}
          </label>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Optional reference images shown in the Real Customer Displays gallery on the product page. If none are uploaded, Real Customer Displays is hidden.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {designs.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear All</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 px-3 py-1.5 text-xs font-semibold text-amber-300 transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Upload Images</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif,.jfif"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = '';
          handleFilesSelected(files);
        }}
        className="hidden"
      />

      {/* Drag & drop upload zone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isDragging) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        className={`rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-slate-800 bg-slate-950/60 hover:border-amber-500/50 hover:bg-slate-950'
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-1.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            {uploadingItems.length > 0 ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UploadCloud className="w-4 h-4" />
            )}
          </div>
          <div className="text-xs">
            <span className="font-bold text-amber-300">Click to upload reference images</span>{' '}
            <span className="text-slate-400">or drag &amp; drop multiple images</span>
          </div>
          <p className="text-[10px] text-slate-500">
            Uploads to Cloudinary • Leave empty to hide the Real Customer Displays section on this product
          </p>
        </div>
      </div>

      {/* Pending Upload Previews */}
      {uploadingItems.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {uploadingItems.map((item) => (
            <div
              key={item.id}
              className="relative rounded-xl overflow-hidden border border-amber-500/50 bg-slate-950"
            >
              <div className="aspect-[4/3] relative overflow-hidden">
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  width={320}
                  height={240}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover opacity-40 blur-[1px]"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/50 p-2 text-center">
                  <Loader2 className="w-4 h-4 text-amber-400 animate-spin mb-1" />
                  <span className="text-[10px] font-semibold text-slate-200 line-clamp-1">
                    Uploading...
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Existing Reference Image Controls */}
      {designs.length > 0 && (
        <div className="space-y-3">
          {designs.map((design, idx) => {
            const selectedSizes = Array.isArray(design.recommendedSizes) ? design.recommendedSizes : [];
            const allChipNames = Array.from(new Set([...sizeOptions, ...selectedSizes]));
            const isVisible = design.isActive !== false;

            return (
              <div
                key={design._id || `${design.imageUrl}-${idx}`}
                className={`rounded-2xl border p-3 transition-colors ${
                  isVisible
                    ? 'border-slate-800 bg-slate-950/80'
                    : 'border-slate-800/60 bg-slate-950/40 opacity-70'
                }`}
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  {/* Thumbnail */}
                  <div className="relative w-full sm:w-28 aspect-[4/3] sm:aspect-square shrink-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                    <OptimizedImage
                      src={design.imageUrl}
                      alt={design.title || `Reference image ${idx + 1}`}
                      width={112}
                      height={112}
                      maxWidth={280}
                      widths={[112, 224, 280]}
                      sizes="(max-width: 640px) 90vw, 112px"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded bg-slate-950/85 border border-slate-700/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-200">
                      #{idx + 1}
                    </span>
                    {isCloudinaryUrl(design.imageUrl) && (
                      <span
                        title="Hosted on Cloudinary"
                        className="absolute bottom-1.5 right-1.5 rounded bg-sky-500/20 border border-sky-400/30 p-1 text-sky-300"
                      >
                        <Cloud className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>

                  {/* Metadata & Controls */}
                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateDesign(idx, { isActive: !isVisible })}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors ${
                            isVisible
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                              : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveDesign(idx, -1)}
                          title="Move up"
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === designs.length - 1}
                          onClick={() => moveDesign(idx, 1)}
                          title="Move down"
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeDesign(idx)}
                          title="Remove reference image"
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-rose-400 hover:bg-rose-500/15"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={design.title || ''}
                        onChange={(e) => updateDesign(idx, { title: e.target.value })}
                        placeholder="Image Title (e.g. Living Room Wall Grid)"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                      <input
                        type="text"
                        value={design.tag || ''}
                        onChange={(e) => updateDesign(idx, { tag: e.target.value })}
                        placeholder="Badge Tag (e.g. Wall Grid, Desktop, Gift)"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    {/* Size compatibility selector */}
                    {allChipNames.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Best For Sizes ({selectedSizes.length === 0 ? 'All Sizes' : `${selectedSizes.length} selected`})
                          </span>
                          {selectedSizes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => updateDesign(idx, { recommendedSizes: [] })}
                              className="text-[10px] font-semibold text-amber-400 hover:underline"
                            >
                              Reset to All Sizes
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {allChipNames.map((sz) => {
                            const active = selectedSizes.includes(sz);
                            return (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => toggleRecommendedSize(idx, sz)}
                                className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                  active
                                    ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                                }`}
                              >
                                {sz}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional URL paste input */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Link2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Or paste a reference image URL (https://...)"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors shrink-0"
        >
          Add URL
        </button>
      </div>
    </div>
  );
}
