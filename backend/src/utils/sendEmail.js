import nodemailer from "nodemailer";

let transporter;
const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
};

const wrapHtml = (title, bodyHtml) => `
<div style="font-family:'Segoe UI',Arial,sans-serif;max-width:560px;margin:0 auto;background:#FBF7F0;padding:32px;border-radius:12px;">
  <div style="border-bottom:3px solid #E8A33D;padding-bottom:16px;margin-bottom:24px;">
    <h1 style="color:#14213D;font-size:20px;margin:0;letter-spacing:0.5px;">CampusFind</h1>
  </div>
  <h2 style="color:#14213D;font-size:18px;">${title}</h2>
  <div style="color:#3d3d3d;font-size:14px;line-height:1.6;">${bodyHtml}</div>
  <p style="margin-top:32px;font-size:12px;color:#8a8a8a;">This is an automated message from CampusFind — your campus lost &amp; found portal.</p>
</div>`;

export const sendEmail = async ({ to, subject, title, bodyHtml }) => {
  try {
    const t = getTransporter();
    await t.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html: wrapHtml(title || subject, bodyHtml),
    });
    return true;
  } catch (err) {
    // Email failures should never crash the request flow
    console.error(`[email] failed to send to ${to}: ${err.message}`);
    return false;
  }
};
