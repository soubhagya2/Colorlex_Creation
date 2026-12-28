const CLOUDINARY_HOST_RE = /^https?:\/\/res\.cloudinary\.com\//i;
const CLOUDINARY_IMAGE_PATH_RE =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/(?:upload|fetch)\/)(.+)$/i;

const VERSION_SEGMENT_RE = /^v\d+$/;
const TRANSFORM_TOKEN_RE = /^(?:[a-z]{1,3}_[^,/]+)$/;
const FULL_URL_SEGMENT_RE = /^https?(?::|%3a)/i;

export const isCloudinaryImageUrl = (url) =>
  typeof url === 'string' &&
  CLOUDINARY_HOST_RE.test(url.trim()) &&
  CLOUDINARY_IMAGE_PATH_RE.test(url.trim());

const splitCloudinaryTail = (tail, isFetch) => {
  const slashIdx = tail.indexOf('/');
  if (slashIdx === -1) {
    return { transformSegment: '', rest: tail };
  }

  const firstSegment = tail.slice(0, slashIdx);
  const afterFirst = tail.slice(slashIdx + 1);

  if (VERSION_SEGMENT_RE.test(firstSegment)) {
    return { transformSegment: '', rest: tail };
  }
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
 * Ensures any Cloudinary image URL uses `f_auto,q_auto,c_limit` (and an optional
 * max width cap) without re-uploading or breaking existing transformation tokens.
 */
export const optimizeCloudinaryUrl = (
  url,
  { maxWidth = 1600, quality = 'auto', format = 'auto', crop = 'limit' } = {}
) => {
  if (!isCloudinaryImageUrl(url)) return url;

  const trimmed = url.trim();
  const match = trimmed.match(CLOUDINARY_IMAGE_PATH_RE);
  if (!match) return trimmed;

  const [, prefix, tail] = match;
  const isFetch = /\/image\/fetch\/$/i.test(prefix);
  const { transformSegment, rest } = splitCloudinaryTail(tail, isFetch);

  const existingTokens = transformSegment ? transformSegment.split(',').filter(Boolean) : [];
  const tokenMap = new Map();
  const orderedKeys = [];

  for (const tok of existingTokens) {
    const underscoreIdx = tok.indexOf('_');
    if (underscoreIdx > 0) {
      const key = tok.slice(0, underscoreIdx);
      if (!tokenMap.has(key)) orderedKeys.push(key);
      tokenMap.set(key, tok);
    } else if (!tokenMap.has(tok)) {
      orderedKeys.push(tok);
      tokenMap.set(tok, tok);
    }
  }

  const setToken = (key, value) => {
    if (!tokenMap.has(key)) orderedKeys.push(key);
    tokenMap.set(key, `${key}_${value}`);
  };

  setToken('f', format);
  setToken('q', quality);
  if (!tokenMap.has('c') || crop === 'limit') {
    setToken('c', crop);
  }

  if (Number.isFinite(Number(maxWidth)) && Number(maxWidth) > 0) {
    const cap = Math.round(Number(maxWidth));
    const existingW = tokenMap.get('w');
    const parsedW = existingW ? Number(existingW.slice(2)) : NaN;
    if (!Number.isFinite(parsedW) || parsedW > cap) {
      setToken('w', cap);
    }
  }

  const canonicalOrder = ['f', 'q', 'c', 'w', 'h', 'dpr'];
  const restKeys = orderedKeys.filter((k) => !canonicalOrder.includes(k));
  const finalTokens = [
    ...canonicalOrder.filter((k) => tokenMap.has(k)).map((k) => tokenMap.get(k)),
    ...restKeys.map((k) => tokenMap.get(k))
  ];

  return `${prefix}${finalTokens.join(',')}/${rest}`;
};

export const optimizeProductMedia = (product) => {
  if (!product) return product;
  return {
    ...product,
    images: Array.isArray(product.images)
      ? product.images.map((img) => optimizeCloudinaryUrl(img, { maxWidth: 1200 }))
      : product.images,
    trendingDesigns: Array.isArray(product.trendingDesigns)
      ? product.trendingDesigns.map((d) =>
          d && d.imageUrl
            ? { ...d, imageUrl: optimizeCloudinaryUrl(d.imageUrl, { maxWidth: 1200 }) }
            : d
        )
      : product.trendingDesigns
  };
};

export const optimizeCategoryMedia = (category) => {
  if (!category) return category;
  const cleanImage =
    category.image === '/uploads/category-default.jpg'
      ? ''
      : optimizeCloudinaryUrl(category.image, { maxWidth: 600 });

  return {
    ...category,
    image: cleanImage,
    products: Array.isArray(category.products)
      ? category.products.map((p) =>
          p && Array.isArray(p.images)
            ? { ...p, images: p.images.map((img) => optimizeCloudinaryUrl(img, { maxWidth: 800 })) }
            : p
        )
      : category.products
  };
};

export const optimizeCmsMedia = (cms) => {
  if (!cms) return cms;
  return {
    ...cms,
    banners: Array.isArray(cms.banners)
      ? cms.banners.map((b) =>
          b && b.image
            ? { ...b, image: optimizeCloudinaryUrl(b.image, { maxWidth: 1600 }) }
            : b
        )
      : cms.banners,
    testimonials: Array.isArray(cms.testimonials)
      ? cms.testimonials.map((t) =>
          t && t.avatar
            ? { ...t, avatar: optimizeCloudinaryUrl(t.avatar, { maxWidth: 200 }) }
            : t
        )
      : cms.testimonials
  };
};
