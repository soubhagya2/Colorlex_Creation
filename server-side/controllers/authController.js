import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendEmail } from '../utils/sendEmail.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'colorlex_super_secret_jwt_key_2026_spec', {
    expiresIn: '7d'
  });
};

export const register = async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || '',
      role: role && ['super_admin', 'staff', 'customer'].includes(role) ? role : 'customer'
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        token
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);

    return res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        token
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    return res.json({ success: true, data: user });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.name = req.body.name || user.name;
    user.phone = req.body.phone || user.phone;
    if (req.body.addresses) {
      user.addresses = req.body.addresses;
    }
    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedUser = await user.save();
    return res.json({
      success: true,
      data: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        addresses: updatedUser.addresses
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.role = role;
    await user.save();
    return res.json({ success: true, message: 'User role updated successfully', data: user });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const hashResetValue = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

export const forgotPassword = async (req, res) => {
  try {
    const email = req.body.email?.toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email address' });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    user.resetPasswordOtp = hashResetValue(otp);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0f172a; color: #e2e8f0; padding: 32px; border-radius: 16px; border: 1px solid #1e293b;">
        <h2 style="margin: 0 0 12px; color: #ffffff;">ColorLex Creation — Password Reset OTP</h2>
        <p style="margin: 0 0 20px; color: #94a3b8; font-size: 14px;">
          Hi ${user.name || 'there'}, we received a request to reset your password. Enter the 6-digit OTP below to set a new password. It expires in <strong>15 minutes</strong>.
        </p>
        <div style="background: #020617; border: 1px solid #334155; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 24px;">
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8; margin-bottom: 6px;">Your 6-Digit OTP</div>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #a855f7;">${otp}</div>
        </div>
        <p style="margin: 0; font-size: 12px; color: #64748b;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `;

    const text = `ColorLex Creation — Password Reset OTP\n\nYour 6-digit OTP: ${otp}\n\nThis OTP expires in 15 minutes.`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'ColorLex Creation — Password Reset OTP',
        html,
        text
      });
    } catch (emailErr) {
      user.resetPasswordOtp = null;
      user.resetPasswordExpires = null;
      await user.save();
      return res.status(500).json({ success: false, message: emailErr.message || 'Failed to send reset OTP email' });
    }

    return res.json({
      success: true,
      message: '6-digit password reset OTP sent to your email.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and 6-digit OTP are required' });
    }

    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetPasswordOtp: hashResetValue(String(otp).trim()),
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetPasswordOtp = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.json({
      success: true,
      message: 'Password has been reset successfully. You can now sign in.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const syncUserCart = async (req, res) => {
  try {
    const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
    const sanitizedItems = rawItems
      .filter((item) => item && item.title)
      .slice(0, 30)
      .map((item) => ({
        product: String(item.product || ''),
        title: String(item.title || 'Custom Print'),
        quantity: Math.max(1, Number(item.quantity || 1)),
        calculatedPrice: Math.max(0, Number(item.calculatedPrice || 0))
      }));

    await User.findByIdAndUpdate(req.user._id, {
      cartItems: sanitizedItems,
      cartUpdatedAt: sanitizedItems.length > 0 ? new Date() : null,
      cartReminderSentAt: null
    });

    return res.json({ success: true, count: sanitizedItems.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
