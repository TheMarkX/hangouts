import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST;
const user = process.env.SMTP_USER;
const password = process.env.SMTP_PASSWORD;

if (!host || !user || !password) {
  throw new Error("SMTP_HOST, SMTP_USER and SMTP_PASSWORD are required.");
}

const transporter = nodemailer.createTransport({
  host,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: { user, pass: password },
});

const from = process.env.SMTP_FROM || user;

export async function sendVerificationEmail(email: string, token: string) {
  const url = new URL(
    process.env.EMAIL_VERIFICATION_URL || "http://localhost:5173/verify-email"
  );
  url.searchParams.set("token", token);

  await transporter.sendMail({
    from,
    to: email,
    subject: "Verify your Hangouts account",
    text: `Verify your email using this link: ${url.toString()}`,
    html: `<p>Welcome to Hangouts!</p><p><a href="${url.toString()}">Verify your email address</a></p><p>This link expires in 24 hours.</p>`,
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const url = new URL(
    process.env.PASSWORD_RESET_URL || "http://localhost:5173/reset-password"
  );
  url.searchParams.set("token", token);

  await transporter.sendMail({
    from,
    to: email,
    subject: "Reset your Hangouts password",
    text: `Reset your password using this link: ${url.toString()}`,
    html: `<p>We received a request to reset your Hangouts password.</p><p><a href="${url.toString()}">Reset your password</a></p><p>This link expires in 30 minutes. If you did not request this, ignore this email.</p>`,
  });
}
