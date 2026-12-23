import { sendEmail, escapeHtml } from '../utils/sendEmail.js';

export const sendCustomerEnquiry = async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim();
    const phone = req.body.phone?.trim() || '';
    const subject = req.body.subject?.trim();
    const message = req.body.message?.trim();

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, subject, and message are required'
      });
    }

    const adminEmail = process.env.ADMIN_MAIL || process.env.MAIL_USER;
    if (!adminEmail) {
      return res.status(500).json({
        success: false,
        message: 'Admin email is not configured (missing ADMIN_MAIL)'
      });
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #e2e8f0; padding: 28px; border-radius: 16px; border: 1px solid #1e293b;">
        <h2 style="margin: 0 0 16px; color: #ffffff;">New Customer Enquiry — ColorLex Creation</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
          <tr>
            <td style="padding: 8px 0; color: #94a3b8; width: 110px;">Name:</td>
            <td style="padding: 8px 0; color: #ffffff; font-weight: bold;">${escapeHtml(name)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #94a3b8;">Email:</td>
            <td style="padding: 8px 0; color: #a855f7;"><a href="mailto:${escapeHtml(email)}" style="color: #a855f7;">${escapeHtml(email)}</a></td>
          </tr>
          ${phone ? `<tr><td style="padding: 8px 0; color: #94a3b8;">Phone:</td><td style="padding: 8px 0; color: #ffffff;">${escapeHtml(phone)}</td></tr>` : ''}
          <tr>
            <td style="padding: 8px 0; color: #94a3b8;">Subject:</td>
            <td style="padding: 8px 0; color: #ffffff;">${escapeHtml(subject)}</td>
          </tr>
        </table>
        <div style="background: #020617; border: 1px solid #334155; border-radius: 12px; padding: 16px;">
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #94a3b8; margin-bottom: 8px;">Message</div>
          <div style="font-size: 14px; line-height: 1.6; color: #e2e8f0; white-space: pre-wrap;">${escapeHtml(message)}</div>
        </div>
      </div>
    `;

    const text = `New Customer Enquiry\n\nName: ${name}\nEmail: ${email}${phone ? `\nPhone: ${phone}` : ''}\nSubject: ${subject}\n\nMessage:\n${message}`;

    await sendEmail({
      to: adminEmail,
      subject: `[Customer Enquiry] ${subject}`,
      html,
      text,
      replyTo: { email, name }
    });

    return res.json({
      success: true,
      message: 'Your enquiry has been sent to our team.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to send enquiry email'
    });
  }
};
