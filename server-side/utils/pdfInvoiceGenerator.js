/**
 * Zero-dependency PDF 1.4 invoice generator for ColorLex Creation orders.
 * Uses standard Type1 Helvetica & Helvetica-Bold fonts for universal compatibility.
 */

const toAscii = (str) =>
  String(str ?? '')
    .replace(/₹/g, 'Rs. ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim();

const pdfEscape = (str) =>
  toAscii(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const formatMoney = (val) => `Rs. ${Number(val || 0).toFixed(2)}`;

const truncate = (str, maxLen) => {
  const clean = toAscii(str);
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 3)}...` : clean;
};

export const generateInvoicePdfBuffer = (order) => {
  const ops = [];

  const drawText = (text, x, y, size = 10, bold = false, rgb = [0.15, 0.18, 0.25]) => {
    const font = bold ? 'F2' : 'F1';
    ops.push(
      `BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfEscape(text)}) Tj ET`
    );
  };

  const drawRect = (x, y, w, h, rgb) => {
    ops.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };

  const drawLine = (x1, y1, x2, y2, rgb = [0.85, 0.87, 0.9], width = 0.75) => {
    ops.push(`${width} w ${rgb[0]} ${rgb[1]} ${rgb[2]} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  };

  // Header Banner
  drawRect(40, 735, 515, 65, [0.48, 0.23, 0.93]);
  drawText('ColorLex Creation', 56, 772, 18, true, [1, 1, 1]);
  drawText('Premium Printing & Packaging Solutions', 56, 754, 9, false, [0.92, 0.88, 1]);
  drawText('INVOICE', 470, 772, 16, true, [1, 1, 1]);
  drawText(`#${order.orderNumber || 'ORDER'}`, 445, 754, 10, false, [0.92, 0.88, 1]);

  // Date & Contact Info
  const orderDate = new Date(order.createdAt || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  drawText(`Date: ${orderDate}`, 40, 712, 9, false, [0.4, 0.45, 0.52]);
  drawText('Support: colorlexcreation@gmail.com | +91 77352 49873', 250, 712, 9, false, [0.4, 0.45, 0.52]);
  drawLine(40, 702, 555, 702);

  // Billed To & Shipping
  const customerName = order.customer?.name || order.guestInfo?.name || 'Valued Customer';
  const customerEmail = order.customer?.email || order.guestInfo?.email || 'N/A';
  const customerPhone = order.customer?.phone || order.guestInfo?.phone || 'N/A';

  drawText('Billed To:', 40, 682, 10, true, [0.3, 0.12, 0.58]);
  drawText(truncate(customerName, 40), 40, 666, 10, true);
  drawText(truncate(customerEmail, 45), 40, 652, 9);
  drawText(`Phone: ${truncate(customerPhone, 30)}`, 40, 638, 9);

  drawText('Shipping & Payment:', 310, 682, 10, true, [0.3, 0.12, 0.58]);
  const addrLine1 = [order.shippingAddress?.street, order.shippingAddress?.city].filter(Boolean).join(', ');
  const addrLine2 = [order.shippingAddress?.state, order.shippingAddress?.zipCode].filter(Boolean).join(' - ');
  drawText(truncate(addrLine1 || 'Store Pickup', 42), 310, 666, 9);
  if (addrLine2) drawText(truncate(addrLine2, 42), 310, 652, 9);
  const payLabel = `${(order.paymentMethod || 'online').toUpperCase()} (${(order.paymentStatus || 'paid').toUpperCase()})`;
  drawText(`Payment: ${payLabel}`, 310, 638, 9, true);

  // Items Table Header
  let y = 605;
  drawRect(40, y, 515, 22, [0.95, 0.94, 1]);
  drawText('#', 48, y + 7, 9, true, [0.36, 0.13, 0.71]);
  drawText('Item & Specifications', 72, y + 7, 9, true, [0.36, 0.13, 0.71]);
  drawText('Qty', 360, y + 7, 9, true, [0.36, 0.13, 0.71]);
  drawText('Unit', 415, y + 7, 9, true, [0.36, 0.13, 0.71]);
  drawText('Total', 490, y + 7, 9, true, [0.36, 0.13, 0.71]);

  y -= 18;
  const items = Array.isArray(order.items) ? order.items : [];
  items.slice(0, 14).forEach((item, idx) => {
    const variants = [
      item.variantSelections?.size,
      item.variantSelections?.material,
      item.variantSelections?.finish
    ]
      .filter(Boolean)
      .join(' | ');

    drawText(String(idx + 1), 48, y, 9);
    drawText(truncate(item.title || 'Custom Print', 44), 72, y, 9, true);
    drawText(String(item.quantity || 1), 365, y, 9);
    drawText(formatMoney(item.unitPrice), 415, y, 9);
    drawText(formatMoney(item.calculatedPrice), 490, y, 9, true);

    if (variants) {
      y -= 12;
      drawText(truncate(variants, 52), 72, y, 8, false, [0.45, 0.5, 0.56]);
    }

    y -= 8;
    drawLine(40, y, 555, y, [0.92, 0.93, 0.95], 0.5);
    y -= 16;
  });

  // Totals Box
  const subtotal = Number(order.totalAmount || 0);
  const discount = Number(order.discountAmount || 0);
  const shipping = Number(order.shippingAmount || 0);
  const finalAmount = Math.max(0, subtotal - discount + shipping);

  y = Math.max(y - 10, 130);
  drawRect(330, y - 62, 225, 82, [0.97, 0.97, 0.99]);
  drawText('Subtotal:', 345, y + 4, 9);
  drawText(formatMoney(subtotal), 475, y + 4, 9);

  let ty = y - 12;
  if (discount > 0) {
    drawText('Discount:', 345, ty, 9, false, [0.05, 0.55, 0.35]);
    drawText(`-${formatMoney(discount)}`, 470, ty, 9, false, [0.05, 0.55, 0.35]);
    ty -= 16;
  }

  drawText('Shipping:', 345, ty, 9);
  drawText(shipping === 0 ? 'FREE' : formatMoney(shipping), 475, ty, 9);
  ty -= 10;
  drawLine(345, ty, 540, ty, [0.48, 0.23, 0.93], 1);
  ty -= 16;
  drawText('Total Paid:', 345, ty, 11, true, [0.3, 0.12, 0.58]);
  drawText(formatMoney(finalAmount), 470, ty, 11, true, [0.3, 0.12, 0.58]);

  // Footer
  drawLine(40, 70, 555, 70);
  drawText('Thank you for choosing ColorLex Creation! For support, email colorlexcreation@gmail.com', 105, 52, 8, false, [0.5, 0.55, 0.6]);

  const contentStream = ops.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
};
