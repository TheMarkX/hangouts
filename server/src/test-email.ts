
import "dotenv/config";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

async function testEmail() {
  try {
    await transporter.verify();

    console.log("Gmail SMTP connection successful!");

    const result = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: process.env.SMTP_USER,
      subject: "Hangouts SMTP Test",
      text: "Congratulations! Hangouts can now send emails.",
      html: "<h1>Hangouts SMTP is working!</h1><p>Your email system is connected.</p>",
    });

    console.log("Email sent:", result.messageId);
  } catch (error) {
    console.error("Email test failed:", error);
  }
}

await testEmail();
