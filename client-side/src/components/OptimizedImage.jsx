import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_FALLBACK_IMAGE,
  buildResponsiveSrcSet,
  getOptimizedImageUrl,
  isValidImageSrc
} from '../utils/imageOptimizer';

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Optimized image component enforcing:
 * - Automatic Cloudinary `f_auto,q_auto,c_limit,w_<maxWidth>` delivery
 * - Responsive `srcSet` & `sizes` for mobile, tablet, and desktop
 * - Native lazy loading + optional IntersectionObserver deferral for below-the-fold grids
 * - Priority loading (`eager`, `fetchpriority="high"`, `decoding="sync"`) for hero / LCP media
 * - One-shot fallback swap on load failure (clears `srcSet` so broken candidates aren't retried)
 * - Explicit `width` and `height` attributes to prevent CLS layout shifts
 */
export default function OptimizedImage({
  src,
  alt = '',
  width,
  height,
  maxWidth = 1200,
  widths,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  quality = 'auto',
  priority = false,
  deferUntilVisible = false,
  rootMargin = '250px',
  fallback = DEFAULT_FALLBACK_IMAGE,
  className = '',
  style,
  title,
  itemProp,
  onClick,
  onLoad,
  onError,
  'aria-hidden': ariaHidden
}) {
  const imgRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [isVisible, setIsVisible] = useState(priority || !deferUntilVisible);

  // Reset failure state if source URL changes
  useEffect(() => {
    setFailed(false);
  }, [src]);

  // Observe intersection when deferring off-screen image requests
  useEffect(() => {
    if (priority || !deferUntilVisible || isVisible) return undefined;
    const node = imgRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [priority, deferUntilVisible, isVisible, rootMargin]);

  const hasValidSrc = isValidImageSrc(src);

  const optimizedSrc = useMemo(() => {
    if (failed || !hasValidSrc) return fallback;
    return getOptimizedImageUrl(src, { width: maxWidth, quality, crop: 'limit', fallback });
  }, [failed, hasValidSrc, src, maxWidth, quality, fallback]);

  const srcSet = useMemo(() => {
    if (failed || !hasValidSrc || !isVisible) return undefined;
    return buildResponsiveSrcSet(src, { widths, maxWidth, quality });
  }, [failed, hasValidSrc, isVisible, src, widths, maxWidth, quality]);

  const handleError = (event) => {
    if (!failed) {
      setFailed(true);
    }
    if (onError) onError(event);
  };

  // React 18 warns on camelCase `fetchPriority`; lowercase `fetchpriority` passes through cleanly
  const priorityProps = priority ? { fetchpriority: 'high' } : {};

  return (
    <img
      ref={imgRef}
      src={isVisible ? optimizedSrc : TRANSPARENT_PIXEL}
      srcSet={isVisible && srcSet ? srcSet : undefined}
      sizes={isVisible && srcSet ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      {...priorityProps}
      onError={handleError}
      onLoad={onLoad}
      onClick={onClick}
      className={className}
      style={style}
      title={title}
      itemProp={itemProp}
      aria-hidden={ariaHidden}
    />
  );
}
