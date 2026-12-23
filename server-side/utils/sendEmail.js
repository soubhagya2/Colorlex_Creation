export const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Sends transactional email via Brevo HTTP API.
 * Uses BREVO_API_KEY and ADMIN_MAIL from environment variables.
 */
export const sendEmail = async ({ to, subject, html, text, replyTo, attachments }) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    throw new Error('Email service is not configured (missing BREVO_API_KEY)');
  }

  const senderEmail = process.env.ADMIN_MAIL || process.env.MAIL_USER;
  if (!senderEmail) {
    throw new Error('Email sender address is not configured (missing ADMIN_MAIL)');
  }

  const payload = {
    sender: {
      name: 'ColorLex Creation',
      email: senderEmail
    },
    to: [{ email: to }],
    subject,
    htmlContent: html,
    textContent: text
  };

  if (replyTo?.email) {
    payload.replyTo = {
      email: replyTo.email,
      ...(replyTo.name ? { name: replyTo.name } : {})
    };
  }

  if (Array.isArray(attachments) && attachments.length > 0) {
    payload.attachment = attachments.map((att) => ({
      name: att.name,
      content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : String(att.content)
    }));
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to send email (${response.status}): ${errorBody}`);
  }

  return response.json();
};
