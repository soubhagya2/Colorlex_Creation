import crypto from 'crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Coupon from '../models/Coupon.js';
import Product from '../models/Product.js';
import { calculateProductPrice } from '../utils/priceCalculator.js';
import { generateInvoiceHtml } from '../utils/invoiceGenerator.js';
import { sendEmail, escapeHtml } from '../utils/sendEmail.js';
import {
  sendPaymentReceiptAndInvoiceEmail,
  sendOrderCancelledEmail,
  sendOrderDispatchedEmail,
  sendOrderDeliveredEmail
} from '../utils/orderEmails.js';

const NOT_DELETED = { isDeleted: { $ne: true } };

const computeOrderTotalWithoutGst = (order) =>
  Math.max(
    0,
    Number(order?.totalAmount || 0) -
      Number(order?.discountAmount || 0) +
      Number(order?.shippingAmount || 0)
  );

const sanitizeOrderTotals = (order) => {
  if (!order) return order;
  const obj = typeof order.toObject === 'function' ? order.toObject() : { ...order };
  obj.taxAmount = 0;
  obj.finalAmount = computeOrderTotalWithoutGst(obj);
  return obj;
};

const computeOrderPricing = async ({ items, couponCode, deliveryType }) => {
  const calculatedItems = [];
  let totalAmount = 0;

  for (const item of items) {
    let product = null;
    if (item.product && mongoose.Types.ObjectId.isValid(item.product)) {
      product = await Product.findById(item.product);
    }
    if (!product && item.slug) {
      product = await Product.findOne({ slug: item.slug });
    }
    if (!product) continue;

    const calc = calculateProductPrice({
      product,
      selectedSize: item.variantSelections?.size,
      selectedMaterial: item.variantSelections?.material,
      selectedFinish: item.variantSelections?.finish,
      selectedTurnaround: item.variantSelections?.turnaround,
      quantity: item.quantity
    });

    const rawSel = item.variantSelections || {};
    const ref = rawSel.referenceDesign;
    const normalizedVariants = {
      size: rawSel.size || '',
      material: rawSel.material || '',
      finish: rawSel.finish || '',
      turnaround: rawSel.turnaround || 'Standard',
      artworkMode: rawSel.artworkMode || '',
      instructions: rawSel.instructions || '',
      ...(ref && ref.imageUrl
        ? {
            referenceDesign: {
              id: String(ref.id || ''),
              title: String(ref.title || '').trim(),
              imageUrl: String(ref.imageUrl).trim(),
              tag: String(ref.tag || '').trim()
            }
          }
        : {})
    };

    calculatedItems.push({
      product: product._id,
      title: product.name,
      variantSelections: normalizedVariants,
      quantity: item.quantity,
      unitPrice: calc.finalUnitPrice,
      calculatedPrice: calc.totalPrice,
      artworkUrl: item.artworkUrl || '',
      designRequestId: item.designRequestId || null
    });

    totalAmount += calc.totalPrice;
  }

  let discountAmount = 0;
  let appliedCouponCode = '';
  let appliedCouponDoc = null;

  if (couponCode && String(couponCode).trim()) {
    const normalizedCode = String(couponCode).trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: normalizedCode, isActive: true });
    const withinUsageLimit = !coupon?.usageLimit || coupon.usedCount < coupon.usageLimit;
    if (
      coupon &&
      new Date() <= new Date(coupon.validUntil) &&
      totalAmount >= coupon.minOrderAmount &&
      withinUsageLimit
    ) {
      if (coupon.discountType === 'percentage') {
        discountAmount = (totalAmount * coupon.discountValue) / 100;
        if (coupon.maxDiscount > 0 && discountAmount > coupon.maxDiscount) {
          discountAmount = coupon.maxDiscount;
        }
      } else {
        discountAmount = coupon.discountValue;
      }
      discountAmount = Math.min(totalAmount, Number(discountAmount.toFixed(2)));
      appliedCouponCode = coupon.code;
      appliedCouponDoc = coupon;
    }
  }

  const shippingAmount = deliveryType === 'pickup' || totalAmount > 2000 ? 0 : 150;
  const netAmount = Math.max(0, totalAmount - discountAmount);
  const finalAmount = Math.max(0, netAmount + shippingAmount);

  return {
    calculatedItems,
    totalAmount,
    discountAmount,
    appliedCouponCode,
    appliedCouponDoc,
    shippingAmount,
    finalAmount
  };
};

export const createRazorpayOrder = async (req, res) => {
  try {
    const { items, couponCode, deliveryType } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart items cannot be empty' });
    }

    const pricing = await computeOrderPricing({ items, couponCode, deliveryType });
    if (pricing.calculatedItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Selected products could not be found. Please refresh and try again.' });
    }

    const amountInPaise = Math.round(pricing.finalAmount * 100);
    if (amountInPaise <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid order amount for online payment' });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';

    if (!keyId || !keySecret) {
      return res.json({
        success: true,
        data: {
          configured: false,
          amount: amountInPaise,
          currency: 'INR',
          keyId
        }
      });
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt: `clx_${Date.now()}`
      })
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok) {
      return res.status(rzpRes.status).json({
        success: false,
        message: rzpData?.error?.description || 'Failed to initialize Razorpay order'
      });
    }

    return res.json({
      success: true,
      data: {
        configured: true,
        orderId: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        keyId
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createOrder = async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, couponCode, guestInfo, deliveryType, razorpayPayment } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart items cannot be empty' });
    }

    const {
      calculatedItems,
      totalAmount,
      discountAmount,
      appliedCouponCode,
      appliedCouponDoc,
      shippingAmount,
      finalAmount
    } = await computeOrderPricing({ items, couponCode, deliveryType });

    if (calculatedItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Selected products could not be found. Please refresh and try again.' });
    }

    let paymentDetails = {
      razorpayOrderId: '',
      razorpayPaymentId: '',
      razorpaySignature: ''
    };

    if (paymentMethod === 'razorpay') {
      if (!razorpayPayment?.razorpay_payment_id) {
        return res.status(400).json({ success: false, message: 'Razorpay payment ID is required' });
      }

      const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
      if (keySecret && razorpayPayment.razorpay_order_id && razorpayPayment.razorpay_signature) {
        const expectedSignature = crypto
          .createHmac('sha256', keySecret)
          .update(`${razorpayPayment.razorpay_order_id}|${razorpayPayment.razorpay_payment_id}`)
          .digest('hex');

        if (expectedSignature !== razorpayPayment.razorpay_signature) {
          return res.status(400).json({ success: false, message: 'Payment signature verification failed' });
        }
      }

      paymentDetails = {
        razorpayOrderId: String(razorpayPayment.razorpay_order_id || ''),
        razorpayPaymentId: String(razorpayPayment.razorpay_payment_id || ''),
        razorpaySignature: String(razorpayPayment.razorpay_signature || '')
      };
    }

    if (appliedCouponDoc) {
      appliedCouponDoc.usedCount += 1;
      await appliedCouponDoc.save();
    }

    const orderNumber = 'CLX-' + Date.now().toString().substring(3) + Math.floor(Math.random() * 100);

    const order = await Order.create({
      orderNumber,
      customer: req.user ? req.user._id : null,
      guestInfo: req.user ? undefined : guestInfo,
      items: calculatedItems,
      totalAmount,
      discountAmount,
      taxAmount: 0,
      shippingAmount,
      finalAmount,
      couponCode: appliedCouponCode,
      shippingAddress,
      paymentMethod: paymentMethod || 'razorpay',
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
      paymentDetails,
      orderStatus: 'Pending'
    });

    const adminEmail = process.env.ADMIN_MAIL || process.env.MAIL_USER;
    if (adminEmail) {
      try {
        const customerName = req.user?.name || guestInfo?.name || 'Customer';
        const customerEmail = req.user?.email || guestInfo?.email || '';
        const customerPhone = req.user?.phone || guestInfo?.phone || '';

        const addrParts = [
          shippingAddress?.street,
          shippingAddress?.city,
          shippingAddress?.state,
          shippingAddress?.zipCode,
          shippingAddress?.country
        ].filter(Boolean);
        const formattedAddress = deliveryType === 'pickup' ? 'Store Pickup' : addrParts.join(', ');

        const itemRowsHtml = calculatedItems
          .map((item) => {
            const variants = [
              item.variantSelections?.size,
              item.variantSelections?.material,
              item.variantSelections?.finish,
              item.variantSelections?.turnaround
            ]
              .filter(Boolean)
              .join(' • ');
            return `
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; color: #ffffff;">
                  <strong>${escapeHtml(item.title)}</strong>
                  ${variants ? `<div style="font-size: 12px; color: #94a3b8;">${escapeHtml(variants)}</div>` : ''}
                </td>
                <td style="padding: 8px 12px; border-bottom: 1px solid #1e293b; color: #e2e8f0; text-align: center;">${escapeHtml(item.quantity)}</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; color: #ffffff; text-align: right;">₹${Number(item.calculatedPrice || 0).toFixed(2)}</td>
              </tr>
            `;
          })
          .join('');

        const itemLinesText = calculatedItems
          .map((item) => `- ${item.title} x${item.quantity} = ₹${Number(item.calculatedPrice || 0).toFixed(2)}`)
          .join('\n');

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #e2e8f0; padding: 28px; border-radius: 16px; border: 1px solid #1e293b;">
            <h2 style="margin: 0 0 6px; color: #ffffff;">New Order Placed</h2>
            <p style="margin: 0 0 18px; color: #a855f7; font-weight: bold; font-size: 14px;">${escapeHtml(orderNumber)}</p>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 14px;">
              <tr><td style="padding: 5px 0; color: #94a3b8; width: 130px;">Customer:</td><td style="padding: 5px 0; color: #ffffff; font-weight: bold;">${escapeHtml(customerName)}</td></tr>
              ${customerEmail ? `<tr><td style="padding: 5px 0; color: #94a3b8;">Email:</td><td style="padding: 5px 0;"><a href="mailto:${escapeHtml(customerEmail)}" style="color: #a855f7;">${escapeHtml(customerEmail)}</a></td></tr>` : ''}
              ${customerPhone ? `<tr><td style="padding: 5px 0; color: #94a3b8;">Phone:</td><td style="padding: 5px 0; color: #ffffff;">${escapeHtml(customerPhone)}</td></tr>` : ''}
              <tr><td style="padding: 5px 0; color: #94a3b8;">Payment:</td><td style="padding: 5px 0; color: #ffffff;">${escapeHtml(order.paymentMethod.toUpperCase())} (${escapeHtml(order.paymentStatus)})</td></tr>
              ${formattedAddress ? `<tr><td style="padding: 5px 0; color: #94a3b8;">Delivery:</td><td style="padding: 5px 0; color: #ffffff;">${escapeHtml(formattedAddress)}</td></tr>` : ''}
            </table>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 13px;">
              <thead>
                <tr>
                  <th style="padding: 8px 0; border-bottom: 1px solid #334155; color: #94a3b8; text-align: left;">Item</th>
                  <th style="padding: 8px 12px; border-bottom: 1px solid #334155; color: #94a3b8; text-align: center;">Qty</th>
                  <th style="padding: 8px 0; border-bottom: 1px solid #334155; color: #94a3b8; text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>${itemRowsHtml}</tbody>
            </table>
            <div style="background: #020617; border: 1px solid #334155; border-radius: 12px; padding: 14px 16px; font-size: 14px;">
              ${discountAmount > 0 ? `<div style="display: flex; justify-content: space-between; color: #94a3b8; margin-bottom: 4px;"><span>Discount (${escapeHtml(appliedCouponCode)}):</span><span>-₹${Number(discountAmount).toFixed(2)}</span></div>` : ''}
              <div style="display: flex; justify-content: space-between; color: #94a3b8; margin-bottom: 6px;"><span>Shipping:</span><span>₹${Number(shippingAmount).toFixed(2)}</span></div>
              <div style="display: flex; justify-content: space-between; color: #ffffff; font-weight: bold; font-size: 16px;"><span>Total Amount:</span><span style="color: #34d399;">₹${Number(finalAmount).toFixed(2)}</span></div>
            </div>
          </div>
        `;

        const text = `New Order Placed (${orderNumber})\n\nCustomer: ${customerName}${customerEmail ? `\nEmail: ${customerEmail}` : ''}${customerPhone ? `\nPhone: ${customerPhone}` : ''}\nPayment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})${formattedAddress ? `\nDelivery: ${formattedAddress}` : ''}\n\nItems:\n${itemLinesText}\n\nShipping: ₹${Number(shippingAmount).toFixed(2)}${discountAmount > 0 ? `\nDiscount (${appliedCouponCode}): -₹${Number(discountAmount).toFixed(2)}` : ''}\nTotal: ₹${Number(finalAmount).toFixed(2)}`;

        await sendEmail({
          to: adminEmail,
          subject: `[New Order ${orderNumber}] ₹${Number(finalAmount).toFixed(2)} — ${customerName}`,
          html,
          text,
          ...(customerEmail ? { replyTo: { email: customerEmail, name: customerName } } : {})
        });
      } catch (emailErr) {
        console.error('Failed to send order notification email:', emailErr.message);
      }
    }

    if (order.paymentStatus === 'paid') {
      try {
        const orderForCustomer = order.toObject();
        if (req.user) {
          orderForCustomer.customer = {
            _id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            phone: req.user.phone
          };
        }
        await sendPaymentReceiptAndInvoiceEmail(orderForCustomer);
      } catch (custEmailErr) {
        console.error('Failed to send customer payment receipt email:', custEmailErr.message);
      }
    }

    return res.status(201).json({ success: true, data: order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id, ...NOT_DELETED })
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 });
    return res.json({ success: true, count: orders.length, data: orders.map(sanitizeOrderTotals) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { orderNumber: id };

    const order = await Order.findOne({ ...query, ...NOT_DELETED })
      .populate('customer', 'name email phone')
      .populate('items.product', 'name images slug');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (req.user && req.user.role === 'customer' && order.customer?._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this order' });
    }

    return res.json({ success: true, data: sanitizeOrderTotals(order) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = { ...NOT_DELETED };

    if (status) {
      query.orderStatus = status;
    }

    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { 'shippingAddress.city': { $regex: search, $options: 'i' } }
      ];
    }

    const orders = await Order.find(query)
      .populate('customer', 'name email phone')
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 });

    return res.json({ success: true, count: orders.length, data: orders.map(sanitizeOrderTotals) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['Pending', 'Design Review', 'Printing', 'Shipped', 'Delivered', 'Cancelled'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status' });
    }

    const order = await Order.findOne({ _id: req.params.id, ...NOT_DELETED }).populate('customer', 'name email phone');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = status;
    if (status === 'Delivered') {
      order.paymentStatus = 'paid';
    }

    await order.save();

    if (previousStatus !== status) {
      try {
        if (status === 'Cancelled') {
          await sendOrderCancelledEmail(order);
        } else if (status === 'Shipped') {
          await sendOrderDispatchedEmail(order);
        } else if (status === 'Delivered') {
          await sendOrderDeliveredEmail(order);
        }
      } catch (emailErr) {
        console.error(`Failed to send order ${status} email:`, emailErr.message);
      }
    }

    return res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: order
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    const allowedPaymentStatuses = ['pending', 'paid', 'failed'];

    if (!allowedPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid payment status' });
    }

    const order = await Order.findOne({ _id: req.params.id, ...NOT_DELETED }).populate('customer', 'name email phone');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousPaymentStatus = order.paymentStatus;
    order.paymentStatus = paymentStatus;
    await order.save();

    if (paymentStatus === 'paid' && previousPaymentStatus !== 'paid') {
      try {
        await sendPaymentReceiptAndInvoiceEmail(order);
      } catch (emailErr) {
        console.error('Failed to send payment receipt email:', emailErr.message);
      }
    }

    return res.json({
      success: true,
      message: `Payment marked as ${paymentStatus}`,
      data: sanitizeOrderTotals(order)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTrackingInfo = async (req, res) => {
  try {
    const { carrier, trackingNumber, estimatedDelivery } = req.body;
    const order = await Order.findOne({ _id: req.params.id, ...NOT_DELETED }).populate('customer', 'name email phone');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    order.trackingInfo = {
      carrier: carrier || 'BlueDart / FedEx Express',
      trackingNumber: trackingNumber || 'TRK-' + Math.floor(Math.random() * 900000 + 100000),
      shippedAt: new Date(),
      estimatedDelivery: estimatedDelivery || '2-3 Business Days'
    };
    order.orderStatus = 'Shipped';

    await order.save();

    try {
      await sendOrderDispatchedEmail(order);
    } catch (emailErr) {
      console.error('Failed to send order dispatched email:', emailErr.message);
    }

    return res.json({ success: true, message: 'Tracking information updated', data: order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }

    const order = await Order.findById(id);
    if (!order || order.isDeleted) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.isDeleted = true;
    order.deletedAt = new Date();
    order.deletedBy = req.user?._id || null;
    await order.save();

    return res.json({
      success: true,
      message: 'Order deleted successfully',
      data: { deletedId: id }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getOrderInvoice = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, ...NOT_DELETED }).populate('customer', 'name email phone');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const html = generateInvoiceHtml(order);
    return res.send(html);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const trackOrder = async (req, res) => {
  try {
    const rawQuery = String(req.query.orderNumber || req.query.query || '').trim();
    if (!rawQuery) {
      return res.status(400).json({
        success: false,
        message: 'Please enter an Order Number (e.g. CLX-...) or Tracking ID'
      });
    }

    const escaped = rawQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactRegex = new RegExp(`^${escaped}$`, 'i');

    const conditions = [
      { orderNumber: exactRegex },
      { 'trackingInfo.trackingNumber': exactRegex }
    ];

    if (mongoose.Types.ObjectId.isValid(rawQuery)) {
      conditions.push({ _id: rawQuery });
    }

    const order = await Order.findOne({ ...NOT_DELETED, $or: conditions })
      .populate('customer', 'name')
      .populate('items.product', 'name images slug');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `No order found matching "${rawQuery}". Please check your Order Number and try again.`
      });
    }

    const rawName = order.customer?.name || order.guestInfo?.name || 'Valued Customer';
    const firstName = rawName.trim().split(/\s+/)[0] || 'Valued Customer';

    return res.json({
      success: true,
      data: {
        _id: order._id,
        orderNumber: order.orderNumber,
        customerFirstName: firstName,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        totalAmount: order.totalAmount,
        discountAmount: order.discountAmount,
        shippingAmount: order.shippingAmount,
        finalAmount: computeOrderTotalWithoutGst(order),
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        trackingInfo: {
          carrier: order.trackingInfo?.carrier || '',
          trackingNumber: order.trackingInfo?.trackingNumber || '',
          shippedAt: order.trackingInfo?.shippedAt || null,
          estimatedDelivery: order.trackingInfo?.estimatedDelivery || ''
        },
        shippingDestination: {
          city: order.shippingAddress?.city || '',
          state: order.shippingAddress?.state || '',
          country: order.shippingAddress?.country || 'India'
        },
        items: (order.items || []).map((item) => ({
          title: item.title,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          calculatedPrice: item.calculatedPrice,
          variantSelections: {
            size: item.variantSelections?.size || '',
            material: item.variantSelections?.material || '',
            finish: item.variantSelections?.finish || '',
            turnaround: item.variantSelections?.turnaround || 'Standard'
          },
          productSlug: item.product?.slug || '',
          image: item.product?.images?.[0] || ''
        }))
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
