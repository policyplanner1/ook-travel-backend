const nodemailer = require('nodemailer');

const parseBoolean = (value) => ['true', '1', 'yes'].includes(String(value || '').toLowerCase());

const getMailConfig = () => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.MAIL_FROM || user;
  const secure = process.env.SMTP_SECURE
    ? parseBoolean(process.env.SMTP_SECURE)
    : port === 465;

  if (!host || !port || !user || !pass || !from) {
    throw new Error('SMTP configuration missing. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM.');
  }

  return {
    host,
    port,
    secure,
    auth: { user, pass },
    from,
  };
};

let transporter;
let cachedFrom;

const getTransporter = () => {
  if (!transporter) {
    const config = getMailConfig();
    cachedFrom = config.from;
    transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.auth,
    });
  }

  return {
    transporter,
    from: cachedFrom,
  };
};

exports.sendPolicyMail = async ({
  to,
  customerName,
  policyNumber,
  uuid,
  pdfBuffer,
}) => {
  if (!to) {
    throw new Error('Recipient email address is required');
  }

  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error('Policy PDF attachment is required');
  }

  const { transporter: mailer, from } = getTransporter();
  const safePolicyNumber = policyNumber || uuid || 'policy';
  const displayName = customerName || 'Customer';

  return mailer.sendMail({
    from,
    to,
    subject: `Your Travel Insurance Invoice - ${safePolicyNumber}`,
    text: [
      `Dear ${displayName},`,
      '',
      'Please find your travel insurance invoice attached with this email.',
      `Reference Number: ${policyNumber || 'N/A'}`,
      `UUID: ${uuid || 'N/A'}`,
      '',
      'Regards,',
      'Policy Planner',
    ].join('\n'),
    html: `
      <p>Dear ${displayName},</p>
      <p>Please find your travel insurance invoice attached with this email.</p>
      <p><strong>Reference Number:</strong> ${policyNumber || 'N/A'}</p>
      <p><strong>UUID:</strong> ${uuid || 'N/A'}</p>
      <p>Regards,<br/>Policy Planner</p>
    `,
    attachments: [
      {
        filename: `invoice-${safePolicyNumber}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
};
