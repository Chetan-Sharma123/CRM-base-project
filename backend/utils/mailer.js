const nodemailer = require('nodemailer');

function isPlaceholder(value) {
  const normalized = (value || '').trim().toLowerCase();
  return (
    !normalized ||
    normalized.startsWith('dummy_') ||
    normalized.startsWith('your_') ||
    normalized.startsWith('replace_')
  );
}

/**
 * Create a Nodemailer transporter if real SMTP credentials are configured.
 * Returns null in local development when credentials are omitted or dummy placeholders.
 */
function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (isPlaceholder(user) || isPlaceholder(pass)) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: user.trim(), pass: pass.trim() },
  });
}

/**
 * Send a transactional email, falling back to console logging when SMTP is unconfigured.
 */
async function sendEmail({ to, subject, text, html }) {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn(`[Mailer] SMTP not configured. Skipping email to ${to}. Subject: ${subject}`);
    console.info(`[Mailer Dev Preview] ${text || html}`);
    return { delivered: false, skipped: true };
  }

  const fromAddress = !isPlaceholder(process.env.SMTP_FROM)
    ? process.env.SMTP_FROM.trim()
    : process.env.SMTP_USER.trim();

  await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, skipped: false };
}

module.exports = { sendEmail };
