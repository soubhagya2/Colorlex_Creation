import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import { calculateProductPrice } from '../utils/priceCalculator.js';
import { getBulkProductReviewStats, getProductReviewSummary } from '../utils/reviewStats.js';
import { optimizeCloudinaryUrl, optimizeProductMedia } from '../utils/cloudinaryUrl.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeImages = (images) => {
  if (!Array.isArray(images)) return [];
  return images
    .map((img) => (typeof img === 'string' ? img.trim() : ''))
    .filter(Boolean)
    .map((img) => optimizeCloudinaryUrl(img, { maxWidth: 1200 }));
};

const sanitizeTrendingDesigns = (designs) => {
  if (!Array.isArray(designs)) return [];
  const seenUrls = new Set();
  const result = [];

  designs.forEach((entry, idx) => {
    const raw = typeof entry === 'string' ? { imageUrl: entry } : entry;
    if (!raw || typeof raw !== 'object') return;

    const rawImageUrl = typeof raw.imageUrl === 'string' ? raw.imageUrl.trim() : '';
    const imageUrl = rawImageUrl ? optimizeCloudinaryUrl(rawImageUrl, { maxWidth: 1200 }) : '';
    if (!imageUrl || seenUrls.has(imageUrl)) return;
    seenUrls.add(imageUrl);

    const sizes = Array.isArray(raw.recommendedSizes)
      ? Array.from(
          new Set(
            raw.recommendedSizes
              .map((s) => (typeof s === 'string' ? s.trim() : ''))
              .filter(Boolean)
          )
        )
      : [];

    const item = {
      title: typeof raw.title === 'string' ? raw.title.trim() : '',
      imageUrl,
      tag: typeof raw.tag === 'string' ? raw.tag.trim() : '',
      recommendedSizes: sizes,
      isActive: raw.isActive !== false,
      displayOrder: Number.isFinite(Number(raw.displayOrder)) ? Number(raw.displayOrder) : idx
    };

    if (raw._id && /^[0-9a-fA-F]{24}$/.test(String(raw._id))) {
      item._id = raw._id;
    }

    result.push(item);
  });

  return result;
};

const formatProductError = (error) => {
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    return `A product with this ${field} already exists.`;
  }
  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    return error.message;
  }
  return error?.message || 'Unexpected product error';
};

export const getProducts = async (req, res) => {
  try {
    const { category, search, featured, bestSeller, sort } = req.query;
    let query = {};

    if (category) {
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(category);
      const catDoc = await Category.findOne(
        isObjectId ? { $or: [{ _id: category }, { slug: category }] } : { slug: category }
      );
      if (catDoc) {
        query.category = catDoc._id;
      }
    }

    if (search && search.trim()) {
      const sanitized = escapeRegex(search.trim());
      const matchingCats = await Category.find({
        $or: [
          { name: { $regex: sanitized, $options: 'i' } },
          { slug: { $regex: sanitized, $options: 'i' } }
        ]
      }).select('_id');
      const catIds = matchingCats.map((c) => c._id);

      query.$or = [
        { name: { $regex: sanitized, $options: 'i' } },
        { description: { $regex: sanitized, $options: 'i' } },
        { sku: { $regex: sanitized, $options: 'i' } },
        ...(catIds.length > 0 ? [{ category: { $in: catIds } }] : [])
      ];
    }

    if (featured === 'true') query.isFeatured = true;
    if (bestSeller === 'true') query.isBestSeller = true;

    let sortOptions = { createdAt: -1 };
    if (sort === 'price_asc') sortOptions = { basePrice: 1 };
    if (sort === 'price_desc') sortOptions = { basePrice: -1 };
    if (sort === 'name') sortOptions = { name: 1 };

    const products = await Product.find(query).populate('category', 'name slug').sort(sortOptions).lean();
    const statsMap = await getBulkProductReviewStats(products.map((p) => p._id));
    const enrichedProducts = products.map((p) => {
      const { reviews: _legacyReviews, ...rest } = p;
      const stats = statsMap.get(String(p._id));
      return optimizeProductMedia({
        ...rest,
        rating: stats?.averageRating ?? 0,
        reviewCount: stats?.totalReviews ?? 0
      });
    });
    return res.json({ success: true, count: enrichedProducts.length, data: enrichedProducts });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getProductBySlugOrId = async (req, res) => {
  try {
    const { identifier } = req.params;
    const isObjectId = identifier.match(/^[0-9a-fA-F]{24}$/);

    const product = await Product.findOne({
      $or: [{ slug: identifier }, isObjectId ? { _id: identifier } : null].filter(Boolean)
    })
      .populate('category', 'name slug')
      .lean();

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const summary = await getProductReviewSummary(product._id);
    const { reviews: _legacyReviews, ...productData } = product;

    return res.json({
      success: true,
      data: optimizeProductMedia({
        ...productData,
        rating: summary.averageRating,
        reviewCount: summary.totalReviews,
        ratingDistribution: summary.ratingDistribution
      })
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      slug,
      sku,
      category,
      description,
      basePrice,
      isFeatured,
      isBestSeller,
      variants,
      bulkPricing,
      turnaroundOptions,
      images,
      trendingDesigns,
      specifications
    } = req.body;

    let generatedSlug =
      (slug && slug.trim()) ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') ||
      'product';
    if (!slug) {
      const existingWithSlug = await Product.exists({ slug: generatedSlug });
      if (existingWithSlug) {
        generatedSlug = `${generatedSlug}-${Math.random().toString(36).substring(2, 6)}`;
      }
    }

    const generatedSku =
      (sku && sku.trim()) || 'CLX-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    const cleanedImages = sanitizeImages(images);
    const cleanedTrendingDesigns = sanitizeTrendingDesigns(trendingDesigns);

    const product = await Product.create({
      name,
      slug: generatedSlug,
      sku: generatedSku,
      category,
      description,
      basePrice: Number(basePrice) || 10,
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      variants: variants || { sizes: [], materials: [], finishes: [] },
      bulkPricing: bulkPricing || [],
      turnaroundOptions: turnaroundOptions || [],
      images: cleanedImages,
      trendingDesigns: cleanedTrendingDesigns,
      specifications: specifications || []
    });

    return res.status(201).json({ success: true, data: product });
  } catch (error) {
    const status =
      error?.code === 11000 || error?.name === 'ValidationError' || error?.name === 'CastError'
        ? 400
        : 500;
    return res.status(status).json({ success: false, message: formatProductError(error) });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const updates = { ...req.body };
    delete updates._id;
    delete updates.__v;
    delete updates.createdAt;
    delete updates.updatedAt;
    delete updates.rating;
    delete updates.reviewCount;
    delete updates.reviews;
    if (!updates.slug || !String(updates.slug).trim()) {
      delete updates.slug;
    }
    if (!updates.sku || !String(updates.sku).trim()) {
      delete updates.sku;
    }
    if (updates.category && typeof updates.category === 'object' && updates.category._id) {
      updates.category = updates.category._id;
    }
    if (updates.basePrice !== undefined) {
      updates.basePrice = Number.isFinite(Number(updates.basePrice)) ? Number(updates.basePrice) : 0;
    }
    if (updates.images !== undefined) {
      updates.images = sanitizeImages(updates.images);
    }
    if (updates.trendingDesigns !== undefined) {
      updates.trendingDesigns = sanitizeTrendingDesigns(updates.trendingDesigns);
    }

    Object.assign(product, updates);
    await product.save();

    return res.json({ success: true, data: product });
  } catch (error) {
    const status =
      error?.code === 11000 || error?.name === 'ValidationError' || error?.name === 'CastError'
        ? 400
        : 500;
    return res.status(status).json({ success: false, message: formatProductError(error) });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    await Review.deleteMany({ product: product._id });
    return res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const calculatePrice = async (req, res) => {
  try {
    const { productId, selectedSize, selectedMaterial, selectedFinish, selectedTurnaround, quantity } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const calculation = calculateProductPrice({
      product,
      selectedSize,
      selectedMaterial,
      selectedFinish,
      selectedTurnaround,
      quantity: Number(quantity) || 1
    });

    return res.json({ success: true, data: calculation });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
