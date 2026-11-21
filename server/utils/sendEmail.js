const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const BRAND_YELLOW = '#FFB800';
const BRAND_BLACK = '#111111';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function formatPKR(value) {
  return `Rs. ${Number(value || 0).toLocaleString('en-PK')}`;
}

function buildOrderInvoiceHtml(order) {
  const rows = (order.items || []).map((item) => `
    <tr>
      <td style="padding:12px 8px;border-bottom:1px solid #eeeeee;color:#222;">${escapeHtml(item.title)}</td>
      <td style="padding:12px 8px;border-bottom:1px solid #eeeeee;text-align:center;color:#555;">${Number(item.quantity) || 0}</td>
      <td style="padding:12px 8px;border-bottom:1px solid #eeeeee;text-align:right;color:#555;white-space:nowrap;">${formatPKR(item.price)}</td>
      <td style="padding:12px 8px;border-bottom:1px solid #eeeeee;text-align:right;color:#222;font-weight:bold;white-space:nowrap;">${formatPKR(Number(item.price || 0) * Number(item.quantity || 0))}</td>
    </tr>`).join('');
  const invoiceLink = escapeHtml(order.invoiceUrl);
  const customerName = escapeHtml(order.customer?.name || 'Customer');
  const orderNumber = escapeHtml(order.orderNumber || '');

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>Your Doom Motors invoice</title></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your Doom Motors order ${orderNumber} invoice is ready.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f4;padding:24px 10px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:26px 30px;background:${BRAND_BLACK};border-bottom:6px solid ${BRAND_YELLOW};">
          <div style="font-size:23px;line-height:1.2;font-weight:800;letter-spacing:1px;color:${BRAND_YELLOW};">DOOMMOTORS.PK</div>
          <div style="padding-top:8px;font-size:12px;color:#eeeeee;">Sales@doommotors.pk &nbsp;|&nbsp; 03111-222357</div>
        </td></tr>
        <tr><td style="padding:28px 30px 12px;">
          <h1 style="margin:0 0 10px;font-size:22px;color:${BRAND_BLACK};">Thanks for your order, ${customerName}!</h1>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6;">Your order <strong style="color:#222;">${orderNumber}</strong> is confirmed. Your invoice is attached to this email.</p>
        </td></tr>
        <tr><td style="padding:14px 30px 8px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:13px;">
            <thead><tr style="background:#f8f8f8;text-align:left;">
              <th style="padding:11px 8px;color:#555;font-size:11px;text-transform:uppercase;">Item</th>
              <th style="padding:11px 8px;text-align:center;color:#555;font-size:11px;text-transform:uppercase;">Qty</th>
              <th style="padding:11px 8px;text-align:right;color:#555;font-size:11px;text-transform:uppercase;">Unit Price</th>
              <th style="padding:11px 8px;text-align:right;color:#555;font-size:11px;text-transform:uppercase;">Total</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </td></tr>
        <tr><td style="padding:12px 30px 24px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
            <tr><td style="padding:5px 0;color:#666;">Subtotal</td><td style="padding:5px 0;text-align:right;color:#444;">${formatPKR(order.subtotal)}</td></tr>
            <tr><td style="padding:5px 0;color:#666;">Shipping fee</td><td style="padding:5px 0;text-align:right;color:#444;">${formatPKR(order.shippingFee)}</td></tr>
            <tr><td style="padding:12px 0 0;border-top:1px solid #dddddd;font-size:16px;font-weight:bold;color:${BRAND_BLACK};">Total (PKR)</td><td style="padding:12px 0 0;border-top:1px solid #dddddd;text-align:right;font-size:18px;font-weight:bold;color:${BRAND_BLACK};">${formatPKR(order.totalAmount)}</td></tr>
          </table>
        </td></tr>
        ${invoiceLink ? `<tr><td align="center" style="padding:0 30px 30px;"><a href="${invoiceLink}" style="display:inline-block;padding:14px 25px;border-radius:5px;background:${BRAND_YELLOW};color:${BRAND_BLACK};font-size:14px;font-weight:bold;text-decoration:none;">Download PDF Invoice</a></td></tr>` : ''}
        <tr><td style="padding:18px 30px;background:#f8f8f8;color:#777;font-size:12px;line-height:1.6;text-align:center;">
          Thank you for choosing Doom Motors. Items may be returned within 7 days, subject to our return policy.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendBrevoEmail({ toEmail, toName, subject, htmlContent, attachment }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) {
    const error = new Error('Brevo email service is not configured');
    error.statusCode = 503;
    throw error;
  }
  if (!toEmail || !subject || !htmlContent) {
    throw new TypeError('Recipient email, subject, and HTML content are required');
  }

  const payload = {
    sender: {
      email: senderEmail,
      name: process.env.BREVO_SENDER_NAME || 'Doom Motors',
    },
    to: [{ email: toEmail, ...(toName ? { name: toName } : {}) }],
    subject,
    htmlContent,
  };
  if (attachment) {
    if (!attachment.name || !attachment.contentBase64) {
      throw new TypeError('Attachment requires a name and base64 content');
    }
    payload.attachment = [{ name: attachment.name, content: attachment.contentBase64 }];
  }

  const response = await fetch(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const responseBody = await response.text();
  let result = {};
  if (responseBody) {
    try {
      result = JSON.parse(responseBody);
    } catch {
      result = { message: responseBody };
    }
  }
  if (!response.ok) {
    const error = new Error(result.message || `Brevo email request failed with status ${response.status}`);
    error.statusCode = 502;
    error.brevoStatus = response.status;
    throw error;
  }
  return result;
}

module.exports = { sendBrevoEmail, buildOrderInvoiceHtml };
