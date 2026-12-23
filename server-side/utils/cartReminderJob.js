import mongoose from 'mongoose';
import User from '../models/User.js';
import { sendCartReminderEmail } from './orderEmails.js';

export const processAbandonedCartReminders = async () => {
  if (mongoose.connection.readyState !== 1) return 0;

  const delayMinutes = Math.max(1, Number(process.env.CART_REMINDER_DELAY_MINUTES || 120));
  const cutoff = new Date(Date.now() - delayMinutes * 60 * 1000);

  const users = await User.find({
    'cartItems.0': { $exists: true },
    cartUpdatedAt: { $lte: cutoff },
    cartReminderSentAt: null
  })
    .select('name email cartItems')
    .limit(50);

  let sentCount = 0;
  for (const user of users) {
    try {
      await sendCartReminderEmail(user);
      user.cartReminderSentAt = new Date();
      await user.save();
      sentCount += 1;
    } catch (err) {
      console.error(`Failed to send cart reminder to ${user.email}:`, err.message);
    }
  }

  return sentCount;
};

export const startCartReminderJob = () => {
  const intervalMs = 15 * 60 * 1000;
  const timer = setInterval(() => {
    processAbandonedCartReminders().catch((err) => {
      console.error('Cart reminder job error:', err.message);
    });
  }, intervalMs);
  if (typeof timer.unref === 'function') timer.unref();
};
