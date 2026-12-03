import Order from '../models/Order.js';
import Review from '../models/Review.js';
import {
  findProductByIdentifier,
  getProductReviewSummary,
  isValidObjectId,
  syncProductRatingStats
} from '../utils/reviewStats.js';

const MAX_COMMENT_LENGTH = 1500;

const parseRatingInput = (rawRating) => {
  if (typeof rawRating === 'number') {
    if (Number.isInteger(rawRating) && rawRating >= 1 && rawRating <= 5) {
      return rawRating;
    }
    return null;
  }
  if (typeof rawRating === 'string' && /^[1-5]$/.test(rawRating.trim())) {
    return Number(rawRating.trim());
  }
  return null;
};

const validateReviewInput = (body = {}) => {
  const rating = parseRatingInput(body.rating);
  if (!rating) {
    return { error: 'Please select a valid star rating between 1 and 5.' };
  }

  let comment = '';
  if (body.comment !== undefined && body.comment !== null) {
    if (typeof body.comment !== 'string') {
      return { error: 'Written feedback must be plain text.' };
    }
    comment = body.comment.trim();
    if (comment.length > MAX_COMMENT_LENGTH) {
      return {
        error: `Written feedback must be ${MAX_COMMENT_LENGTH} characters or fewer.`
      };
    }
  }

  return { rating, comment };
};

const findVerifiedPurchaseOrder = async (userId, productId) => {
  if (!userId || !productId) return null;

  return Order.findOne({
    customer: userId,
    'items.product': productId,
    orderStatus: { $ne: 'Cancelled' },
    $or: [{ paymentStatus: 'paid' }, { orderStatus: 'Delivered' }]
  })
    .select('_id items orderStatus paymentStatus createdAt')
    .sort({ createdAt: -1 });
};

const hasPendingPurchaseOrder = async (userId, productId) => {
  if (!userId || !productId) return false;
  const pendingOrder = await Order.findOne({
    customer: userId,
    'items.product': productId,
    orderStatus: { $ne: 'Cancelled' },
    paymentStatus: { $ne: 'failed' }
  }).select('_id');
  return Boolean(pendingOrder);
};

const extractPurchasedVariant = (order, productId) => {
  if (!order || !Array.isArray(order.items)) {
    return { size: '', material: '', finish: '' };
  }
  const matchedItem = order.items.find(
    (item) => String(item.product) === String(productId)
  );
  const sel = matchedItem?.variantSelections || {};
  return {
    size: String(sel.size || '').trim(),
    material: String(sel.material || '').trim(),
    finish: String(sel.finish || '').trim()
  };
};

const serializeReview = (reviewDoc, currentUserId = null) => {
  if (!reviewDoc) return null;
  const customerObj =
    reviewDoc.customer && typeof reviewDoc.customer === 'object' ? reviewDoc.customer : null;
  const customerId = customerObj?._id
    ? String(customerObj._id)
    : String(reviewDoc.customer || '');
  const isOwner = Boolean(
    currentUserId && customerId && customerId === String(currentUserId)
  );

  return {
    _id: reviewDoc._id,
    product: reviewDoc.product,
    rating: reviewDoc.rating,
    comment: reviewDoc.comment || '',
    verifiedPurchase: Boolean(reviewDoc.verifiedPurchase),
    purchasedVariant: {
      size: reviewDoc.purchasedVariant?.size || '',
      material: reviewDoc.purchasedVariant?.material || '',
      finish: reviewDoc.purchasedVariant?.finish || ''
    },
    isEdited: Boolean(reviewDoc.isEdited),
    editedAt: reviewDoc.editedAt || null,
    createdAt: reviewDoc.createdAt,
    updatedAt: reviewDoc.updatedAt,
    customer: {
      _id: customerId,
      name: customerObj?.name || 'Verified Customer',
      avatar: customerObj?.avatar || ''
    },
    isOwner
  };
};

const buildSortOption = (sort) => {
  switch (sort) {
    case 'oldest':
      return { createdAt: 1 };
    case 'highest':
      return { rating: -1, createdAt: -1 };
    case 'lowest':
      return { rating: 1, createdAt: -1 };
    case 'newest':
    default:
      return { createdAt: -1 };
  }
};

export const getProductReviews = async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.productIdentifier);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const requestedPage = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 4));
    const parsedRatingFilter = parseRatingInput(req.query.rating);
    const sortOption = buildSortOption(req.query.sort);

    const listFilter = {
      product: product._id,
      ...(parsedRatingFilter ? { rating: parsedRatingFilter } : {})
    };

    const [summary, totalItems] = await Promise.all([
      getProductReviewSummary(product._id),
      Review.countDocuments(listFilter)
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
    const page = totalPages > 0 ? Math.min(requestedPage, totalPages) : 1;

    const reviewDocs =
      totalItems > 0
        ? await Review.find(listFilter)
            .populate('customer', 'name avatar')
            .sort(sortOption)
            .skip((page - 1) * limit)
            .limit(limit)
        : [];

    const currentUserId = req.user?._id || null;
    const reviews = reviewDocs.map((doc) => serializeReview(doc, currentUserId));

    let eligibility = {
      isAuthenticated: false,
      hasPurchased: false,
      hasPendingOrder: false,
      hasReviewed: false,
      canReview: false,
      existingReview: null
    };

    if (currentUserId) {
      const [existingDoc, verifiedOrder] = await Promise.all([
        Review.findOne({ product: product._id, customer: currentUserId }).populate(
          'customer',
          'name avatar'
        ),
        findVerifiedPurchaseOrder(currentUserId, product._id)
      ]);

      const hasPurchased = Boolean(verifiedOrder);
      const hasReviewed = Boolean(existingDoc);
      const hasPendingOrder = !hasPurchased && !hasReviewed
        ? await hasPendingPurchaseOrder(currentUserId, product._id)
        : false;

      eligibility = {
        isAuthenticated: true,
        hasPurchased,
        hasPendingOrder,
        hasReviewed,
        canReview: hasPurchased && !hasReviewed,
        existingReview: existingDoc ? serializeReview(existingDoc, currentUserId) : null
      };
    }

    return res.json({
      success: true,
      data: {
        productId: product._id,
        summary,
        reviews,
        pagination: {
          page,
          limit,
          totalItems,
          totalPages,
          hasPrevPage: page > 1,
          hasNextPage: totalPages > 0 && page < totalPages
        },
        eligibility
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createProductReview = async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.productIdentifier);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const validation = validateReviewInput(req.body);
    if (validation.error) {
      return res.status(400).json({ success: false, message: validation.error });
    }

    const existingReview = await Review.findOne({
      product: product._id,
      customer: req.user._id
    });
    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this product. You can edit or delete your existing review.'
      });
    }

    const verifiedOrder = await findVerifiedPurchaseOrder(req.user._id, product._id);
    if (!verifiedOrder) {
      return res.status(403).json({
        success: false,
        message: 'Only authenticated customers who have purchased this product can submit a review.'
      });
    }

    const purchasedVariant = extractPurchasedVariant(verifiedOrder, product._id);

    const created = await Review.create({
      product: product._id,
      customer: req.user._id,
      order: verifiedOrder._id,
      rating: validation.rating,
      comment: validation.comment,
      verifiedPurchase: true,
      purchasedVariant
    });

    await created.populate('customer', 'name avatar');
    const summary = await syncProductRatingStats(product._id);

    return res.status(201).json({
      success: true,
      message: 'Thank you for sharing your verified review!',
      data: {
        review: serializeReview(created, req.user._id),
        summary
      }
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this product. You can edit or delete your existing review.'
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!isValidObjectId(reviewId)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID' });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    if (String(review.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit another customer’s review'
      });
    }

    const validation = validateReviewInput(req.body);
    if (validation.error) {
      return res.status(400).json({ success: false, message: validation.error });
    }

    review.rating = validation.rating;
    review.comment = validation.comment;
    review.isEdited = true;
    review.editedAt = new Date();
    await review.save();
    await review.populate('customer', 'name avatar');

    const summary = await syncProductRatingStats(review.product);

    return res.json({
      success: true,
      message: 'Your review has been updated.',
      data: {
        review: serializeReview(review, req.user._id),
        summary
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!isValidObjectId(reviewId)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID' });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    if (String(review.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete another customer’s review'
      });
    }

    const productId = review.product;
    await review.deleteOne();
    const summary = await syncProductRatingStats(productId);

    return res.json({
      success: true,
      message: 'Your review has been deleted.',
      data: {
        deletedId: reviewId,
        summary
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
