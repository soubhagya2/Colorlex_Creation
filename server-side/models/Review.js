import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    customerName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ''
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be a whole number between 1 and 5'
      }
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: ''
    },
    verifiedPurchase: {
      type: Boolean,
      default: true
    },
    addedByAdmin: {
      type: Boolean,
      default: false
    },
    purchasedVariant: {
      size: { type: String, default: '' },
      material: { type: String, default: '' },
      finish: { type: String, default: '' }
    },
    isEdited: {
      type: Boolean,
      default: false
    },
    editedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// Prevent duplicate reviews by the same registered customer for the same product
reviewSchema.index(
  { product: 1, customer: 1 },
  {
    unique: true,
    partialFilterExpression: { customer: { $type: 'objectId' } }
  }
);
reviewSchema.index({ product: 1, createdAt: -1 });
reviewSchema.index({ product: 1, rating: 1 });

export default mongoose.models.Review || mongoose.model('Review', reviewSchema);
