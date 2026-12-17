const axios = require('axios');
const nodemailer = require('nodemailer');
const env = require('../config/environment');

// Escapes HTML special characters to prevent HTML injection in email content.
function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

// Safely resolves the active frontend base URL using only whitelisted CORS origins.
function resolveFrontendBaseUrl(req) {
  const rawOrigin =
    (typeof req?.get === 'function' ? req.get('origin') : req?.headers?.origin) || '';
  const origin = String(rawOrigin).trim().replace(/\/+$/, '');

  if (origin && env.frontendOrigins.includes(origin)) {
    return origin;
  }

  return env.frontendBaseUrl;
}

// Creates a direct IPv4 Gmail SMTP transporter with explicit TLS settings.
function createGmailTransporter({ port, secure }) {
  const allowInsecureDevTls =
    !env.isProduction && process.env.SMTP_TLS_INSECURE === 'true';

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port,
    secure,
    requireTLS: !secure,
    family: 4,
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: {
      servername: 'smtp.gmail.com',
      minVersion: 'TLSv1.2',
      rejectUnauthorized: !allowInsecureDevTls
    },
    auth: {
      user: env.gmail.user,
      pass: env.gmail.appPassword
    }
  });
}

// Sends an email via Gmail SMTP (tries STARTTLS 587 first, falls back to SSL 465 on socket error).
async function sendViaGmail({ to, subject, html, text }) {
  if (!env.gmail.user || !env.gmail.appPassword) {
    return { sent: false, reason: 'GMAIL_NOT_CONFIGURED' };
  }

  const mailOptions = {
    from: env.emailFrom || `EduLearn <${env.gmail.user}>`,
    to,
    subject,
    text,
    html
  };

  const attempts = [
    { port: 587, secure: false },
    { port: 465, secure: true }
  ];

  let lastError = null;
  let lastPort = null;

  for (const config of attempts) {
    const transporter = createGmailTransporter(config);
    lastPort = config.port;
    try {
      const info = await transporter.sendMail(mailOptions);
      return {
        sent: true,
        provider: 'gmail',
        email_id: info.messageId
      };
    } catch (error) {
      lastError = error;
      const isSocketError = ['ESOCKET', 'ETIMEDOUT', 'ECONNECTION', 'ECONNREFUSED'].includes(
        error.code
      );
      if (!isSocketError) {
        break;
      }
    } finally {
      transporter.close();
    }
  }

  // Never log passwords, tokens, or email content.
  console.error('Gmail email delivery failed:', {
    port: lastPort,
    code: lastError?.code || 'SMTP_ERROR',
    responseCode: lastError?.responseCode || null,
    command: lastError?.command || null,
    message: lastError?.message || 'Unknown SMTP error'
  });

  // Fall back to Resend over HTTPS (port 443) if configured.
  if (env.resendApiKey && env.emailFrom) {
    const fallback = await sendViaResend({ to, subject, html, text });
    if (fallback.sent) {
      return fallback;
    }
  }

  return {
    sent: false,
    provider: 'gmail',
    reason: 'EMAIL_DELIVERY_FAILED'
  };
}

// Sends an email via Resend REST API over HTTPS port 443.
async function sendViaResend({ to, subject, html, text }) {
  if (!env.resendApiKey || !env.emailFrom) {
    return { sent: false, reason: 'RESEND_NOT_CONFIGURED' };
  }

  try {
    const response = await axios.post(
      'https://api.resend.com/emails',
      {
        from: env.emailFrom,
        to: [to],
        subject,
        html,
        text
      },
      {
        headers: {
          Authorization: `Bearer ${env.resendApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );

    return {
      sent: true,
      provider: 'resend',
      email_id: response.data.id
    };
  } catch (error) {
    console.error('Resend email delivery failed:', {
      status: error.response?.status || 'NETWORK_ERROR',
      code: error.code || 'UNKNOWN_ERROR',
      message: error.response?.data?.message || error.message
    });

    return {
      sent: false,
      provider: 'resend',
      reason: 'EMAIL_DELIVERY_FAILED'
    };
  }
}

// Dispatches email using the active provider configured in Server/.env.
async function sendEmail({ to, subject, html, text }) {
  if (env.emailProvider === 'gmail') {
    return sendViaGmail({ to, subject, html, text });
  }

  if (env.emailProvider === 'resend') {
    return sendViaResend({ to, subject, html, text });
  }

  return { sent: false, reason: 'EMAIL_PROVIDER_NOT_CONFIGURED' };
}

function wrapEmailLayout({ heading, bodyHtml, ctaLabel, ctaUrl, footerText }) {
  const safeHeading = escapeHtml(heading);
  const safeCtaLabel = escapeHtml(ctaLabel);
  const safeCtaUrl = escapeHtml(ctaUrl);
  const safeFooter = escapeHtml(footerText);

  return `
    <div style="background:#f8fafc;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
        <div style="background:#0f172a;padding:20px 28px">
          <span style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:-0.01em">EduLearn</span>
        </div>
        <div style="padding:28px">
          <h2 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a">${safeHeading}</h2>
          <div style="font-size:14px;line-height:1.6;color:#334155">${bodyHtml}</div>
          <div style="margin:24px 0">
            <a href="${safeCtaUrl}"
               style="display:inline-block;padding:12px 22px;background:#2563eb;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;border-radius:8px">
              ${safeCtaLabel}
            </a>
          </div>
          <p style="margin:0 0 8px;font-size:12px;color:#64748b">
            If the button does not work, copy and paste this link into your browser:
          </p>
          <p style="margin:0;font-size:12px;word-break:break-all;color:#2563eb">${safeCtaUrl}</p>
        </div>
        <div style="border-top:1px solid #e2e8f0;background:#f8fafc;padding:16px 28px;font-size:12px;color:#64748b">
          ${safeFooter}
        </div>
      </div>
    </div>
  `;
}

// Creates and sends a welcome + email verification message.
async function sendVerificationEmail({ email, firstName, token, req = null }) {
  const baseUrl = resolveFrontendBaseUrl(req);
  const verificationUrl =
    `${baseUrl}/verify-email?token=${encodeURIComponent(token)}`;

  const safeName = escapeHtml(firstName || 'Learner');

  return sendEmail({
    to: email,
    subject: 'Verify your EduLearn email address',
    text: `Hello ${firstName || 'Learner'},\n\nWelcome to EduLearn! Please verify your email address by opening the link below:\n${verificationUrl}\n\nThis link expires in 24 hours. If you did not create an EduLearn account, you can ignore this email.`,
    html: wrapEmailLayout({
      heading: 'Welcome to EduLearn — verify your email',
      bodyHtml: `
        <p style="margin:0 0 12px">Hello ${safeName},</p>
        <p style="margin:0">Thank you for joining EduLearn. Please confirm your email address to secure your account and unlock verified completion certificates.</p>
      `,
      ctaLabel: 'Verify Email Address',
      ctaUrl: verificationUrl,
      footerText: 'This verification link expires in 24 hours. If you did not create this account, you can safely ignore this email.'
    })
  });
}

// Creates and sends a password-reset email pointing to /forgot-password?token=...
async function sendPasswordResetEmail({ email, firstName, token, req = null }) {
  const baseUrl = resolveFrontendBaseUrl(req);
  const resetUrl =
    `${baseUrl}/forgot-password?token=${encodeURIComponent(token)}`;

  const safeName = escapeHtml(firstName || 'Learner');

  return sendEmail({
    to: email,
    subject: 'Reset your EduLearn password',
    text: `Hello ${firstName || 'Learner'},\n\nA password reset was requested for your EduLearn account. Open the link below to set a new password:\n${resetUrl}\n\nThis link expires in 30 minutes and can only be used once.`,
    html: wrapEmailLayout({
      heading: 'Reset your password',
      bodyHtml: `
        <p style="margin:0 0 12px">Hello ${safeName},</p>
        <p style="margin:0">We received a request to reset the password for your EduLearn account. Click the button below to choose a new password.</p>
      `,
      ctaLabel: 'Reset Password',
      ctaUrl: resetUrl,
      footerText: 'This link expires in 30 minutes and can only be used once. If you did not request a password reset, you can ignore this email.'
    })
  });
}

function getEmailProviderStatus() {
  return {
    provider: env.emailProvider,
    configured: env.emailProvider !== 'none'
  };
}

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  getEmailProviderStatus
};