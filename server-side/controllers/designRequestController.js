import DesignRequest from '../models/DesignRequest.js';
import Product from '../models/Product.js';
import { sendEmail, escapeHtml } from '../utils/sendEmail.js';

export const createDesignRequest = async (req, res) => {
  try {
    const { title, description, productId, specs, referenceFiles, guestDetails } = req.body;

    const requestNumber = 'REQ-' + Date.now().toString().substring(4) + Math.floor(Math.random() * 90 + 10);

    const designReq = await DesignRequest.create({
      requestNumber,
      customer: req.user ? req.user._id : null,
      guestDetails: req.user ? undefined : guestDetails,
      product: productId || null,
      title,
      description,
      specs: specs || {},
      referenceFiles: referenceFiles || [],
      status: 'pending_proof'
    });

    const adminEmail = process.env.ADMIN_MAIL || process.env.MAIL_USER;
    if (adminEmail) {
      try {
        const requesterName = req.user?.name || guestDetails?.name || 'Customer';
        const requesterEmail = req.user?.email || guestDetails?.email || '';
        const requesterPhone = req.user?.phone || guestDetails?.phone || '';
        const productDoc = productId ? await Product.findById(productId).select('name').lean() : null;

        const specEntries = [
          ['Size', specs?.size],
          ['Material', specs?.material],
          ['Finish', specs?.finish],
          ['Quantity', specs?.quantity]
        ].filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '');

        const files = Array.isArray(referenceFiles) ? referenceFiles.filter(Boolean) : [];

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #e2e8f0; padding: 28px; border-radius: 16px; border: 1px solid #1e293b;">
            <h2 style="margin: 0 0 6px; color: #ffffff;">New Custom Design Request</h2>
            <p style="margin: 0 0 18px; color: #a855f7; font-weight: bold; font-size: 13px;">${escapeHtml(requestNumber)}</p>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 14px;">
              <tr><td style="padding: 6px 0; color: #94a3b8; width: 120px;">Customer:</td><td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${escapeHtml(requesterName)}</td></tr>
              ${requesterEmail ? `<tr><td style="padding: 6px 0; color: #94a3b8;">Email:</td><td style="padding: 6px 0;"><a href="mailto:${escapeHtml(requesterEmail)}" style="color: #a855f7;">${escapeHtml(requesterEmail)}</a></td></tr>` : ''}
              ${requesterPhone ? `<tr><td style="padding: 6px 0; color: #94a3b8;">Phone:</td><td style="padding: 6px 0; color: #ffffff;">${escapeHtml(requesterPhone)}</td></tr>` : ''}
              ${productDoc?.name ? `<tr><td style="padding: 6px 0; color: #94a3b8;">Product:</td><td style="padding: 6px 0; color: #ffffff;">${escapeHtml(productDoc.name)}</td></tr>` : ''}
              <tr><td style="padding: 6px 0; color: #94a3b8;">Title:</td><td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${escapeHtml(title)}</td></tr>
              ${specEntries.map(([label, val]) => `<tr><td style="padding: 6px 0; color: #94a3b8;">${escapeHtml(label)}:</td><td style="padding: 6px 0; color: #ffffff;">${escapeHtml(val)}</td></tr>`).join('')}
            </table>
            <div style="background: #020617; border: 1px solid #334155; border-radius: 12px; padding: 16px; margin-bottom: ${files.length ? '16px' : '0'};">
              <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #94a3b8; margin-bottom: 8px;">Description</div>
              <div style="font-size: 14px; line-height: 1.6; color: #e2e8f0; white-space: pre-wrap;">${escapeHtml(description)}</div>
            </div>
            ${files.length ? `<div style="font-size: 13px; color: #94a3b8;"><strong style="color: #ffffff;">Reference Files:</strong><ul style="margin: 6px 0 0; padding-left: 18px;">${files.map((url) => `<li><a href="${escapeHtml(url)}" style="color: #818cf8;">${escapeHtml(url)}</a></li>`).join('')}</ul></div>` : ''}
          </div>
        `;

        const text = `New Custom Design Request (${requestNumber})\n\nCustomer: ${requesterName}${requesterEmail ? `\nEmail: ${requesterEmail}` : ''}${requesterPhone ? `\nPhone: ${requesterPhone}` : ''}${productDoc?.name ? `\nProduct: ${productDoc.name}` : ''}\nTitle: ${title}\n${specEntries.map(([l, v]) => `${l}: ${v}`).join('\n')}\n\nDescription:\n${description}${files.length ? `\n\nReference Files:\n${files.join('\n')}` : ''}`;

        await sendEmail({
          to: adminEmail,
          subject: `[Design Request ${requestNumber}] ${title}`,
          html,
          text,
          ...(requesterEmail ? { replyTo: { email: requesterEmail, name: requesterName } } : {})
        });
      } catch (emailErr) {
        console.error('Failed to send design request notification email:', emailErr.message);
      }
    }

    return res.status(201).json({ success: true, data: designReq });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDesignRequests = async (req, res) => {
  try {
    let query = {};
    if (req.user && req.user.role === 'customer') {
      query.customer = req.user._id;
    }

    const requests = await DesignRequest.find(query)
      .populate('customer', 'name email phone')
      .populate('product', 'name images')
      .sort({ createdAt: -1 });

    return res.json({ success: true, count: requests.length, data: requests });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDesignRequestById = async (req, res) => {
  try {
    const request = await DesignRequest.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('product', 'name images');

    if (!request) return res.status(404).json({ success: false, message: 'Design request not found' });
    return res.json({ success: true, data: request });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const uploadProof = async (req, res) => {
  try {
    const { proofUrl, notes } = req.body;
    const request = await DesignRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Design request not found' });

    const nextVersion = request.proofs.length + 1;
    const newProof = {
      proofUrl,
      notes: notes || 'Proof version ' + nextVersion,
      version: nextVersion,
      uploadedBy: req.user ? req.user.name : 'Staff',
      uploadedAt: new Date(),
      status: 'pending_review'
    };

    request.proofs.push(newProof);
    request.status = 'proof_uploaded';
    await request.save();

    return res.json({ success: true, message: 'Design proof uploaded successfully', data: request });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const customerProofFeedback = async (req, res) => {
  try {
    const { proofId, action, feedback } = req.body;
    const request = await DesignRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Design request not found' });

    const proof = request.proofs.id(proofId) || request.proofs[request.proofs.length - 1];
    if (!proof) return res.status(404).json({ success: false, message: 'Proof file not found' });

    if (action === 'approve') {
      proof.status = 'approved';
      request.status = 'approved';
    } else {
      proof.status = 'revision_requested';
      proof.customerFeedback = feedback || 'Revision requested';
      request.status = 'revision_requested';
    }

    await request.save();
    return res.json({
      success: true,
      message: action === 'approve' ? 'Proof approved successfully!' : 'Revision request submitted',
      data: request
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
