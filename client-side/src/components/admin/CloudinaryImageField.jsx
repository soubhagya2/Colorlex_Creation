import React, { useRef, useState } from 'react';
import { UploadCloud, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { uploadImagesToCloudinary } from '../../services/api';
import OptimizedImage from '../OptimizedImage';

/**
 * Single-image URL input paired with a direct Cloudinary upload button and thumbnail preview.
 */
export default function CloudinaryImageField({
  label,
  value = '',
  onChange,
  folder = 'uploads',
  placeholder = 'https://res.cloudinary.com/...',
  required = false
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image is too large', {
        description: 'Maximum allowed image size is 10 MB.'
      });
      return;
    }

    setUploading(true);
    const toastId = toast.loading('Uploading image to Cloudinary...');
    try {
      const res = await uploadImagesToCloudinary([file], folder);
      const uploadedUrl = res?.fileUrl || res?.urls?.[0];
      if (!uploadedUrl) {
        throw new Error('No image URL returned from Cloudinary');
      }
      onChange(uploadedUrl);
      toast.success('Image uploaded to Cloudinary', { id: toastId });
    } catch (err) {
      toast.error('Cloudinary upload failed', {
        id: toastId,
        description: err.message
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-semibold text-slate-300">{label}</label>
      )}

      <div className="flex items-center gap-2">
        {value && (
          <OptimizedImage
            src={value}
            alt="Preview"
            width={40}
            height={40}
            maxWidth={120}
            widths={[80, 120]}
            sizes="40px"
            className="w-10 h-10 rounded-xl object-cover border border-slate-800 shrink-0 bg-slate-950"
          />
        )}

        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
        />

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-xs font-semibold text-purple-300 transition-colors shrink-0 disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <UploadCloud className="w-3.5 h-3.5" />
          )}
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
        </button>
      </div>
    </div>
  );
}
