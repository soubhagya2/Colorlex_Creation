import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Product from '../models/Product.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const isValidObjectId = (value) => OBJECT_ID_REGEX.test(String(value || '').trim());

/**
 * Finds a product by slug or MongoDB ObjectId.
 */
export const findProductByIdentifier = async (identifier) => {
  const clean = String(identifier || '').trim();
  if (!clean) return null;

  const query = isValidObjectId(clean)
    ? { $or: [{ slug: clean }, { _id: clean }] }
    : { slug: clean };

  return Product.findOne(query);
};

/**
 * Aggregates average rating, total review count, and 1-5 star distribution for a single product.
 */
export const getProductReviewSummary = async (productId) => {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (!productId || !isValidObjectId(productId)) {
    return { averageRating: 0, totalReviews: 0, ratingDistribution: distribution };
  }

  const rows = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    { $group: { _id: '$rating', count: { $sum: 1 } } }
  ]);

  let totalReviews = 0;
  let weightedSum = 0;

  for (const row of rows) {
    const star = Number(row._id);
    const count = Number(row.count) || 0;
    if (star >= 1 && star <= 5) {
      distribution[star] = count;
      totalReviews += count;
      weightedSum += star * count;
    }
  }

  const averageRating =
    totalReviews > 0 ? Number((weightedSum / totalReviews).toFixed(1)) : 0;

  return {
    averageRating,
    totalReviews,
    ratingDistribution: distribution
  };
};

/**
 * Aggregates live rating and review counts for multiple products at once.
 */
export const getBulkProductReviewStats = async (productIds = []) => {
  const validIds = productIds
    .filter((id) => isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(String(id)));

  const statsMap = new Map();
  if (validIds.length === 0) return statsMap;

  const rows = await Review.aggregate([
    { $match: { product: { $in: validIds } } },
    {
      $group: {
        _id: '$product',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 }
      }
    }
  ]);

  for (const row of rows) {
    statsMap.set(String(row._id), {
      averageRating: Number((Number(row.averageRating) || 0).toFixed(1)),
      totalReviews: Number(row.totalReviews) || 0
    });
  }

  return statsMap;
};

/**
 * Recomputes a product's rating & reviewCount from genuine Review documents and persists them.
 */
export const syncProductRatingStats = async (productId) => {
  const summary = await getProductReviewSummary(productId);
  if (productId && isValidObjectId(productId)) {
    await Product.findByIdAndUpdate(productId, {
      rating: summary.averageRating,
      reviewCount: summary.totalReviews
    });
  }
  return summary;
};
