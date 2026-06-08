const nodemailer = require('nodemailer');

// console.log('[Mailer] SMTP config:', {
//   host: process.env.SMTP_HOST,
//   port: process.env.SMTP_PORT,
//   secure: process.env.SMTP_SECURE,
//   user: process.env.SMTP_USER,
//   from: process.env.MAIL_FROM,
//   passSet: !!process.env.SMTP_PASS,
// });

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  requireTLS: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

exports.sendWelcomeEmail = async (to, fullName) => {
  console.log(`[Mailer] Attempting to send welcome email to: ${to}, name: ${fullName}`);
  try {
    const info = await transporter.sendMail({
      from: `"Ook Travel" <${process.env.MAIL_FROM}>`,
      to,
      subject: 'Welcome to Ook Travel!',
      html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:8px">
        <h2 style="color:#1d4ed8;margin-bottom:8px">Welcome aboard, ${fullName}!</h2>
        <p style="color:#374151;font-size:15px">
          Thank you for signing up with <strong>Ook Travel</strong>. You have been successfully onboarded.
        </p>
        <p style="color:#374151;font-size:15px">
          You can now log in and start exploring travel insurance plans tailored just for you.
        </p>
        <p style="color:#6b7280;font-size:13px;margin-top:32px">
          If you did not create this account, please ignore this email or contact our support team.
        </p>
        <p style="color:#6b7280;font-size:13px">— Team Ook Travel</p>
      </div>
    `,
    });
    console.log(`[Mailer] Welcome email sent successfully. MessageId: ${info.messageId}`);
  } catch (err) {
    console.error('[Mailer] Failed to send welcome email:', err.message);
    console.error('[Mailer] Error details:', err);
    throw err;
  }
};
