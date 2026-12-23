import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  country: { type: String, default: 'India' },
  isDefault: { type: Boolean, default: false }
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['super_admin', 'staff', 'customer'], default: 'customer' },
    phone: { type: String, default: '' },
    addresses: [addressSchema],
    avatar: { type: String, default: '' },
    resetPasswordOtp: { type: String, default: null },
    resetPasswordExpires: { type: Date, default: null },
    cartItems: [
      {
        product: { type: String, default: '' },
        title: { type: String, default: '' },
        quantity: { type: Number, default: 1 },
        calculatedPrice: { type: Number, default: 0 }
      }
    ],
    cartUpdatedAt: { type: Date, default: null },
    cartReminderSentAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model('User', userSchema);
