import { sendEmail, escapeHtml } from './sendEmail.js';
import { generateInvoicePdfBuffer } from './pdfInvoiceGenerator.js';

const getCustomerContact = (order) => ({
  name: order.customer?.name || order.guestInfo?.name || 'Valued Customer',
  email: order.customer?.email || order.guestInfo?.email || ''
});

const getOrderFinalAmount = (order) =>
  Math.max(
    0,
    Number(order?.totalAmount || 0) -
      Number(order?.discountAmount || 0) +
      Number(order?.shippingAmount || 0)
  );

const buildItemsSummaryHtml = (order) =>
  (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; color: #ffffff;">${escapeHtml(item.title)}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #1e293b; color: #e2e8f0; text-align: center;">${escapeHtml(item.quantity)}</td>
        <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; color: #ffffff; text-align: right;">₹${Number(item.calculatedPrice || 0).toFixed(2)}</td>
      </tr>`
    )
    .join('');

const wrapEmailShell = ({ heading, subheading, bodyHtml }) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #e2e8f0; padding: 28px; border-radius: 16px; border: 1px solid #1e293b;">
    <h2 style="margin: 0 0 6px; color: #ffffff;">${heading}</h2>
    <p style="margin: 0 0 20px; color: #a855f7; font-weight: bold; font-size: 13px;">${subheading}</p>
    ${bodyHtml}
    <p style="margin: 22px 0 0; font-size: 12px; color: #64748b;">
      Questions? Reply to this email or contact us at colorlexcreation@gmail.com.
    </p>
  </div>
`;

export const sendPaymentReceiptAndInvoiceEmail = async (order) => {
  const { name, email } = getCustomerContact(order);
  if (!email) return;

  const finalAmount = getOrderFinalAmount(order);
  const paymentId = order.paymentDetails?.razorpayPaymentId;
  const pdfBuffer = generateInvoicePdfBuffer(order);

  const html = wrapEmailShell({
    heading: 'Payment Successful — Receipt & Invoice',
    subheading: `Order #${escapeHtml(order.orderNumber)}`,
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 14px; color: #cbd5e1;">
        Hi ${escapeHtml(name)}, thank you for your payment! Your order has been confirmed and your PDF invoice is attached to this email.
      </p>
      <div style="background: #020617; border: 1px solid #334155; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px; font-size: 13px;">
        <div><strong>Amount Paid:</strong> <span style="color: #34d399;">₹${finalAmount.toFixed(2)}</span></div>
        <div style="margin-top: 4px;"><strong>Payment Method:</strong> ${escapeHtml((order.paymentMethod || 'online').toUpperCase())}</div>
        ${paymentId ? `<div style="margin-top: 4px;"><strong>Transaction ID:</strong> ${escapeHtml(paymentId)}</div>` : ''}
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
        <thead>
          <tr>
            <th style="padding: 8px 0; border-bottom: 1px solid #334155; color: #94a3b8; text-align: left;">Item</th>
            <th style="padding: 8px 12px; border-bottom: 1px solid #334155; color: #94a3b8; text-align: center;">Qty</th>
            <th style="padding: 8px 0; border-bottom: 1px solid #334155; color: #94a3b8; text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>${buildItemsSummaryHtml(order)}</tbody>
      </table>
    `
  });

  await sendEmail({
    to: email,
    subject: `Payment Receipt & Invoice — Order #${order.orderNumber}`,
    html,
    text: `Hi ${name}, payment of ₹${finalAmount.toFixed(2)} for Order #${order.orderNumber} was successful. Your PDF invoice is attached.`,
    attachments: [
      {
        name: `Invoice-${order.orderNumber}.pdf`,
        content: pdfBuffer
      }
    ]
  });
};

export const sendOrderCancelledEmail = async (order) => {
  const { name, email } = getCustomerContact(order);
  if (!email) return;

  const finalAmount = getOrderFinalAmount(order);
  const html = wrapEmailShell({
    heading: 'Order Cancelled',
    subheading: `Order #${escapeHtml(order.orderNumber)}`,
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 14px; color: #cbd5e1;">
        Hi ${escapeHtml(name)}, your order <strong>#${escapeHtml(order.orderNumber)}</strong> (₹${finalAmount.toFixed(2)}) has been cancelled.
      </p>
      <p style="margin: 0; font-size: 13px; color: #94a3b8;">
        If you paid online, any applicable refund will be processed to your original payment method within 5–7 business days.
      </p>
    `
  });

  await sendEmail({
    to: email,
    subject: `Order Cancelled — #${order.orderNumber}`,
    html,
    text: `Hi ${name}, your ColorLex Creation order #${order.orderNumber} (₹${finalAmount.toFixed(2)}) has been cancelled.`
  });
};

export const sendOrderDispatchedEmail = async (order) => {
  const { name, email } = getCustomerContact(order);
  if (!email) return;

  const tracking = order.trackingInfo || {};
  const html = wrapEmailShell({
    heading: 'Your Order Has Been Dispatched!',
    subheading: `Order #${escapeHtml(order.orderNumber)}`,
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 14px; color: #cbd5e1;">
        Hi ${escapeHtml(name)}, great news! Your custom print order is on its way.
      </p>
      <div style="background: #020617; border: 1px solid #334155; border-radius: 12px; padding: 14px 16px; font-size: 13px;">
        <div><strong>Carrier:</strong> ${escapeHtml(tracking.carrier || 'Express Courier')}</div>
        ${tracking.trackingNumber ? `<div style="margin-top: 4px;"><strong>Tracking Number:</strong> <span style="color: #a855f7;">${escapeHtml(tracking.trackingNumber)}</span></div>` : ''}
        <div style="margin-top: 4px;"><strong>Estimated Delivery:</strong> ${escapeHtml(tracking.estimatedDelivery || '2-3 Business Days')}</div>
      </div>
    `
  });

  await sendEmail({
    to: email,
    subject: `Order Dispatched — #${order.orderNumber}`,
    html,
    text: `Hi ${name}, your ColorLex Creation order #${order.orderNumber} has been dispatched.${tracking.trackingNumber ? ` Tracking: ${tracking.trackingNumber} (${tracking.carrier || 'Courier'})` : ''}`
  });
};

export const sendOrderDeliveredEmail = async (order) => {
  const { name, email } = getCustomerContact(order);
  if (!email) return;

  const pdfBuffer = generateInvoicePdfBuffer(order);
  const html = wrapEmailShell({
    heading: 'Order Delivered!',
    subheading: `Order #${escapeHtml(order.orderNumber)}`,
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 14px; color: #cbd5e1;">
        Hi ${escapeHtml(name)}, your order <strong>#${escapeHtml(order.orderNumber)}</strong> has been delivered! We hope you love your prints.
      </p>
      <p style="margin: 0; font-size: 13px; color: #94a3b8;">
        Your PDF invoice is attached for your records.
      </p>
    `
  });

  await sendEmail({
    to: email,
    subject: `Order Delivered — #${order.orderNumber}`,
    html,
    text: `Hi ${name}, your ColorLex Creation order #${order.orderNumber} has been delivered!`,
    attachments: [
      {
        name: `Invoice-${order.orderNumber}.pdf`,
        content: pdfBuffer
      }
    ]
  });
};

export const sendCartReminderEmail = async (user, clientUrl) => {
  if (!user?.email || !Array.isArray(user.cartItems) || user.cartItems.length === 0) return;

  const cartLink = `${(clientUrl || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '')}/cart`;
  const rowsHtml = user.cartItems
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; color: #ffffff;">${escapeHtml(item.title)}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #1e293b; color: #e2e8f0; text-align: center;">${escapeHtml(item.quantity)}</td>
        <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; color: #ffffff; text-align: right;">₹${Number(item.calculatedPrice || 0).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const html = wrapEmailShell({
    heading: 'You Left Items in Your Cart!',
    subheading: 'ColorLex Creation',
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 14px; color: #cbd5e1;">
        Hi ${escapeHtml(user.name || 'there')}, your custom print items are waiting for you. Complete your order before they're gone!
      </p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
        <thead>
          <tr>
            <th style="padding: 8px 0; border-bottom: 1px solid #334155; color: #94a3b8; text-align: left;">Item</th>
            <th style="padding: 8px 12px; border-bottom: 1px solid #334155; color: #94a3b8; text-align: center;">Qty</th>
            <th style="padding: 8px 0; border-bottom: 1px solid #334155; color: #94a3b8; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="text-align: center;">
        <a href="${escapeHtml(cartLink)}" style="display: inline-block; background: linear-gradient(90deg, #9333ea, #4f46e5); color: #ffffff; text-decoration: none; font-weight: bold; padding: 12px 26px; border-radius: 10px; font-size: 14px;">
          Return to Cart
        </a>
      </div>
    `
  });

  await sendEmail({
    to: user.email,
    subject: 'You left items in your ColorLex cart',
    html,
    text: `Hi ${user.name || 'there'}, you left ${user.cartItems.length} item(s) in your ColorLex Creation cart. Complete your order here: ${cartLink}`
  });
};
