import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  X,
  Star,
  ChevronLeft,
  ChevronRight,
  Link2,
  Loader2,
  Cloud,
  ImagePlus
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

/**
 * Multi-image Cloudinary gallery uploader for admin products.
 * Supports drag-and-drop, multi-file upload, reordering, setting primary cover, and URL paste.
 */
export default function ProductImageGalleryUpload({
  images = [],
  onChange,
  onUploadingChange,
  folder = 'products'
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
        previewUrl,
        file
      };
    });

    setUploadingItems((prev) => [
      ...prev,
      ...pending.map(({ id, name, previewUrl }) => ({ id, name, previewUrl }))
    ]);

    const toastId = toast.loading(
      `Uploading ${pending.length} image${pending.length > 1 ? 's' : ''} to Cloudinary...`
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
              const current = Array.isArray(prev) ? prev.filter(Boolean) : [];
              const merged = [...current];
              uploadedUrls.forEach((url) => {
                if (!merged.includes(url)) merged.push(url);
              });
              return merged;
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
        `${successCount} image${successCount > 1 ? 's' : ''} uploaded to Cloudinary`,
        {
          id: toastId,
          description: 'Added to product gallery. Click Save Product Details to apply changes.'
        }
      );
    } else if (successCount > 0 && failCount > 0) {
      toast.warning(
        `Uploaded ${successCount} image${successCount > 1 ? 's' : ''}, ${failCount} failed`,
        {
          id: toastId,
          description: lastError
        }
      );
    } else {
      toast.error('Cloudinary upload failed', {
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

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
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

    if (images.includes(trimmed)) {
      toast.info('Image already in gallery');
      setUrlInput('');
      return;
    }

    onChange((prev) => [...(Array.isArray(prev) ? prev.filter(Boolean) : []), trimmed]);
    setUrlInput('');
    toast.success('Image URL added to gallery');
  };

  const handleRemove = (idx) => {
    onChange((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSetPrimary = (idx) => {
    if (idx === 0) return;
    onChange((prev) => {
      const next = [...prev];
      const [selected] = next.splice(idx, 1);
      next.unshift(selected);
      return next;
    });
    toast.success('Updated primary cover image');
  };

  const handleMove = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    onChange((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  const cleanImages = (images || []).filter(Boolean);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <label className="block text-xs font-semibold text-slate-300">
            Product Images Gallery ({cleanImages.length})
          </label>
          <p className="text-[11px] text-slate-500">
            Upload multiple photos to Cloudinary. First image is used as the product cover.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 px-3 py-1.5 text-xs font-semibold text-purple-300 transition-colors"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>Upload Images</span>
        </button>
      </div>

      {/* Hidden multi-file input */}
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

      {/* Drag & drop zone */}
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
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-purple-500 bg-purple-500/10'
            : 'border-slate-800 bg-slate-950/60 hover:border-purple-500/50 hover:bg-slate-950'
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            {uploadingItems.length > 0 ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <UploadCloud className="w-5 h-5" />
            )}
          </div>
          <div className="text-xs">
            <span className="font-bold text-purple-300">Click to choose images</span>{' '}
            <span className="text-slate-400">or drag and drop multiple files here</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Uploads straight to Cloudinary • JPG, PNG, WEBP, GIF, SVG (up to 10 MB each)
          </p>
        </div>
      </div>

      {/* Gallery Grid + Active Upload Placeholders */}
      {(cleanImages.length > 0 || uploadingItems.length > 0) && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {cleanImages.map((imgUrl, idx) => (
            <div
              key={`${imgUrl}-${idx}`}
              className={`group relative rounded-xl overflow-hidden border bg-slate-950 ${
                idx === 0
                  ? 'border-purple-500/70 ring-1 ring-purple-500/40'
                  : 'border-slate-800'
              }`}
            >
              <div className="aspect-[4/3] bg-slate-900 overflow-hidden relative">
                <OptimizedImage
                  src={imgUrl}
                  alt={`Product view ${idx + 1}`}
                  width={320}
                  height={240}
                  maxWidth={400}
                  widths={[200, 320, 400]}
                  sizes="(max-width: 640px) 45vw, 180px"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40 pointer-events-none" />

                {/* Top badges */}
                <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                  {idx === 0 ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-600 text-[9px] font-bold uppercase text-white shadow">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      Cover
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-slate-900/85 text-[9px] font-bold text-slate-300 border border-slate-700/80">
                      #{idx + 1}
                    </span>
                  )}
                </div>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  title="Remove image"
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-950/85 hover:bg-rose-600 text-slate-300 hover:text-white border border-slate-700/80 flex items-center justify-center transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {/* Bottom controls */}
                <div className="absolute bottom-1.5 inset-x-1.5 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        title="Move left"
                        className="w-6 h-6 rounded-md bg-slate-950/85 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 flex items-center justify-center"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {idx < cleanImages.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        title="Move right"
                        className="w-6 h-6 rounded-md bg-slate-950/85 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 flex items-center justify-center"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {isCloudinaryUrl(imgUrl) && (
                      <span
                        title="Hosted on Cloudinary"
                        className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center"
                      >
                        <Cloud className="w-2.5 h-2.5" />
                      </span>
                    )}
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(idx)}
                        title="Set as primary cover image"
                        className="px-1.5 py-0.5 rounded bg-slate-950/85 hover:bg-purple-600 text-[9px] font-bold text-slate-200 hover:text-white border border-slate-700/80 transition-colors"
                      >
                        Make Cover
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {uploadingItems.map((item) => (
            <div
              key={item.id}
              className="relative rounded-xl overflow-hidden border border-purple-500/50 bg-slate-950"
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
                  <Loader2 className="w-5 h-5 text-purple-400 animate-spin mb-1" />
                  <span className="text-[10px] font-semibold text-slate-200 line-clamp-1">
                    Uploading...
                  </span>
                </div>
              </div>
            </div>
          ))}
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
            placeholder="Or paste an external image URL (https://...)"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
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
