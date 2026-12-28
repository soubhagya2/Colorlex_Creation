import { getMediaUrl } from '../services/api';

export const DEFAULT_FALLBACK_IMAGE = '/images/placeholder.svg';

const CLOUDINARY_HOST_RE = /^https?:\/\/res\.cloudinary\.com\//i;
const CLOUDINARY_IMAGE_PATH_RE =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/(?:upload|fetch)\/)(.+)$/i;

const VERSION_SEGMENT_RE = /^v\d+$/;
const TRANSFORM_TOKEN_RE = /^(?:[a-z]{1,3}_[^,/]+)$/;
const FULL_URL_SEGMENT_RE = /^https?(?::|%3a)/i;

const DEFAULT_BREAKPOINTS = [320, 480, 640, 800, 1024, 1280, 1600];

const isValidWidth = (value) => Number.isFinite(Number(value)) && Number(value) > 0;

/**
 * Checks whether a URL is hosted on Cloudinary's image delivery pipeline
 * (either `image/upload` or `image/fetch`).
 */
export const isCloudinaryUrl = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return CLOUDINARY_HOST_RE.test(trimmed) && CLOUDINARY_IMAGE_PATH_RE.test(trimmed);
};

/**
 * Checks whether a URL looks like a safe, non-placeholder image source.
 */
export const isValidImageSrc = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed === 'COLORLEX_IN_HOUSE_DESIGN') return false;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/')
  ) {
    return true;
  }
  return false;
};

/**
 * Splits a Cloudinary path tail into (existingTransformSegment, assetRest).
 * Handles chained transformations, version segments (`v12345`), and `image/fetch` URLs.
 */
const splitCloudinaryTail = (tail, isFetch) => {
  const slashIdx = tail.indexOf('/');
  if (slashIdx === -1) {
    return { transformSegment: '', rest: tail };
  }

  const firstSegment = tail.slice(0, slashIdx);
  const afterFirst = tail.slice(slashIdx + 1);

  // Version segment means there are no transformations ahead of it
  if (VERSION_SEGMENT_RE.test(firstSegment)) {
    return { transformSegment: '', rest: tail };
  }

  // Encoded or raw remote URL in image/fetch means no transformations ahead of it
  if (isFetch && FULL_URL_SEGMENT_RE.test(firstSegment)) {
    return { transformSegment: '', rest: tail };
  }

  const tokens = firstSegment.split(',').filter(Boolean);
  const looksLikeTransforms =
    tokens.length > 0 && tokens.every((tok) => TRANSFORM_TOKEN_RE.test(tok));

  if (looksLikeTransforms) {
    return { transformSegment: firstSegment, rest: afterFirst };
  }

  return { transformSegment: '', rest: tail };
};

/**
 * Optimizes a Cloudinary URL without re-uploading by ensuring:
 * - `f_auto` (modern WebP/AVIF format negotiation)
 * - `q_auto` (perceptual compression for JPG/PNG)
 * - `c_limit` (resize down while preserving original aspect ratio, never upscaling)
 * - `w_<maxWidth>` (appropriate dimensions)
 *
 * Existing unrelated transformation tokens are preserved; duplicate tokens are avoided.
 */
export const optimizeCloudinaryUrl = (
  url,
  { width, quality = 'auto', format = 'auto', crop = 'limit', forceWidth = false } = {}
) => {
  if (!isCloudinaryUrl(url)) return url;

  const trimmed = url.trim();
  const match = trimmed.match(CLOUDINARY_IMAGE_PATH_RE);
  if (!match) return trimmed;

  const [, prefix, tail] = match;
  const isFetch = /\/image\/fetch\/$/i.test(prefix);
  const { transformSegment, rest } = splitCloudinaryTail(tail, isFetch);

  const existingTokens = transformSegment ? transformSegment.split(',').filter(Boolean) : [];
  const tokenMap = new Map();
  const orderedKeys = [];

  existingTokens.forEach((tok) => {
    const underscoreIdx = tok.indexOf('_');
    if (underscoreIdx > 0) {
      const key = tok.slice(0, underscoreIdx);
      if (!tokenMap.has(key)) orderedKeys.push(key);
      tokenMap.set(key, tok);
    } else if (!tokenMap.has(tok)) {
      orderedKeys.push(tok);
      tokenMap.set(tok, tok);
    }
  });

  const setToken = (key, value) => {
    if (!tokenMap.has(key)) orderedKeys.push(key);
    tokenMap.set(key, `${key}_${value}`);
  };

  // Always enforce modern format negotiation & automatic quality compression
  setToken('f', format);
  if (!tokenMap.has('q') || quality !== 'auto') {
    setToken('q', quality);
  } else {
    setToken('q', 'auto');
  }

  // Always enforce c_limit when resizing or if no non-destructive crop mode is set
  const existingCrop = tokenMap.get('c');
  if (!existingCrop || crop === 'limit') {
    setToken('c', crop);
  }

  if (isValidWidth(width)) {
    const targetW = Math.round(Number(width));
    const existingW = tokenMap.get('w');
    const parsedExistingW = existingW ? Number(existingW.slice(2)) : NaN;
    if (forceWidth || !Number.isFinite(parsedExistingW) || parsedExistingW > targetW) {
      setToken('w', targetW);
    }
  }

  // Keep f_, q_, c_, w_ in canonical order for maximum CDN cache hits
  const canonicalOrder = ['f', 'q', 'c', 'w', 'h', 'dpr'];
  const restKeys = orderedKeys.filter((k) => !canonicalOrder.includes(k));
  const finalTokens = [
    ...canonicalOrder.filter((k) => tokenMap.has(k)).map((k) => tokenMap.get(k)),
    ...restKeys.map((k) => tokenMap.get(k))
  ];

  return `${prefix}${finalTokens.join(',')}/${rest}`;
};

/**
 * Optimizes Unsplash URLs when used as static fallbacks or external seeds.
 */
export const optimizeUnsplashUrl = (url, { width, quality = 80 } = {}) => {
  if (typeof url !== 'string' || !url.includes('images.unsplash.com/')) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('auto', 'format');
    parsed.searchParams.set('q', String(quality));
    if (!parsed.searchParams.get('fit') || parsed.searchParams.get('fit') === 'crop') {
      parsed.searchParams.set('fit', 'max');
    }
    if (isValidWidth(width)) {
      parsed.searchParams.set('w', String(Math.round(Number(width))));
    }
    return parsed.toString();
  } catch {
    return url;
  }
};

/**
 * Resolves a media path (backend `/uploads/...`, local `/images/...`, or external URL)
 * and applies Cloudinary / Unsplash delivery optimizations automatically.
 */
export const getOptimizedImageUrl = (
  rawUrl,
  options = {}
) => {
  if (!isValidImageSrc(rawUrl)) return options.fallback || '';
  const resolved = getMediaUrl(rawUrl.trim());
  if (!resolved) return options.fallback || '';

  if (isCloudinaryUrl(resolved)) {
    return optimizeCloudinaryUrl(resolved, options);
  }
  if (resolved.includes('images.unsplash.com/')) {
    return optimizeUnsplashUrl(resolved, options);
  }
  return resolved;
};

/**
 * Generates a responsive `srcSet` string for Cloudinary or Unsplash URLs so mobile,
 * tablet, and desktop viewports download appropriately sized images.
 */
export const buildResponsiveSrcSet = (
  rawUrl,
  { widths = DEFAULT_BREAKPOINTS, maxWidth, quality = 'auto' } = {}
) => {
  if (!isValidImageSrc(rawUrl)) return undefined;
  const resolved = getMediaUrl(rawUrl.trim());
  const cap = isValidWidth(maxWidth) ? Math.round(Number(maxWidth)) : Infinity;

  const filteredWidths = Array.from(
    new Set(
      widths
        .map((w) => Math.round(Number(w)))
        .filter((w) => w > 0 && w <= cap)
        .concat(Number.isFinite(cap) ? [cap] : [])
    )
  ).sort((a, b) => a - b);

  if (filteredWidths.length === 0) return undefined;

  if (isCloudinaryUrl(resolved)) {
    return filteredWidths
      .map(
        (w) =>
          `${optimizeCloudinaryUrl(resolved, { width: w, quality, crop: 'limit', forceWidth: true })} ${w}w`
      )
      .join(', ');
  }

  if (resolved.includes('images.unsplash.com/')) {
    const q = quality === 'auto' ? 80 : quality;
    return filteredWidths
      .map((w) => `${optimizeUnsplashUrl(resolved, { width: w, quality: q })} ${w}w`)
      .join(', ');
  }

  return undefined;
};

/**
 * Safe one-shot `onError` handler that swaps failed images to a fallback image
 * and clears `srcSet` so the browser does not retry broken responsive candidates.
 */
export const handleImageError = (event, fallback = DEFAULT_FALLBACK_IMAGE) => {
  const img = event?.currentTarget;
  if (!img || img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.removeAttribute('srcset');
  img.src = fallback;
};
