const nodemailer = require("nodemailer");
const { logger } = require("../config/logger");

let _transporter = null;

/**
 * Lazily creates (and caches) the Nodemailer transporter.
 * In development with no email credentials, logs the email to console
 * instead of attempting to send — zero config required for local dev.
 */
const getTransporter = async () => {
  if (_transporter) return _transporter;

  const hasCredentials = process.env.EMAIL_USER && process.env.EMAIL_PASS;

  if (!hasCredentials) {
    // Dev mode: return a null transporter; sendMail will log instead of sending
    logger.info("📧 No EMAIL_USER/EMAIL_PASS set — emails will be logged to console in dev");
    _transporter = null;
    return null;
  }

  _transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.ethereal.email",
    port: parseInt(process.env.EMAIL_PORT || "587", 10),
    secure: parseInt(process.env.EMAIL_PORT || "587", 10) === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  return _transporter;
};

/**
 * Core send helper. Logs preview URL in development.
 */
const sendMail = async ({ to, subject, html }) => {
  try {
    const transporter = await getTransporter();

    // Dev mode without credentials — log the email instead of sending
    if (!transporter) {
      logger.info({
        msg: "📧 [DEV EMAIL — not sent]",
        to,
        subject,
        link: html.match(/href="([^"]+)"/)?.[1],
      });
      return null;
    }

    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || "StackTrace <noreply@stacktrace.dev>",
      to,
      subject,
      html,
    });
    return info;
  } catch (err) {
    // Email failure must never crash the app — log and continue
    logger.error({ msg: "Email send failed", to, subject, err: err.message });
  }
};

// ─── Templates ────────────────────────────────────────────────────────────────

const sendVerifyEmail = (user, token) => {
  const url = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
  return sendMail({
    to: user.email,
    subject: "Verify your StackTrace account",
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto">
        <h2>Welcome to StackTrace, ${user.name}!</h2>
        <p>Please verify your email address to get started:</p>
        <a href="${url}" style="
          display:inline-block;padding:12px 24px;background:#6366F1;
          color:#fff;text-decoration:none;border-radius:6px;font-weight:600;
        ">Verify Email</a>
        <p style="color:#888;font-size:13px;margin-top:24px">
          This link expires in 24 hours. If you didn't create an account, ignore this email.
        </p>
      </div>
    `,
  });
};

const sendPasswordReset = (user, token) => {
  const url = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
  return sendMail({
    to: user.email,
    subject: "Reset your StackTrace password",
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto">
        <h2>Password Reset Request</h2>
        <p>Hi ${user.name}, click the button below to reset your password:</p>
        <a href="${url}" style="
          display:inline-block;padding:12px 24px;background:#F43F5E;
          color:#fff;text-decoration:none;border-radius:6px;font-weight:600;
        ">Reset Password</a>
        <p style="color:#888;font-size:13px;margin-top:24px">
          This link expires in 1 hour. If you didn't request this, ignore this email.
        </p>
      </div>
    `,
  });
};

module.exports = { sendMail, sendVerifyEmail, sendPasswordReset };
