const nodemailer = require("nodemailer");
const { env } = require("../config/env");

let transporter = null;

function isEmailConfigured() {
  return Boolean(env.SMTP_HOST && env.SMTP_FROM);
}

function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          }
        : undefined,
  });
  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  const t = getTransporter();
  const payload = {
    from: env.SMTP_FROM,
    to,
    subject,
    text,
    html: html || undefined,
  };

  if (!t) {
    console.info("[email:dev] Skipping send (SMTP not configured). To:", to, "Subject:", subject);
    console.info(text);
    return { skipped: true };
  }

  await t.sendMail(payload);
  return { skipped: false };
}

module.exports = { sendEmail, isEmailConfigured };
