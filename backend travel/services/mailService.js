const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');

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

// Generates the 8.5 x 11 inch (LETTER) white-theme PDF certificate buffer
const generateCertificatePdf = ({ agentName, agentId, certId, dateStr, refCode }) =>
  new Promise((resolve, reject) => {
    const PDFDocument = require('pdfkit');
    const chunks = [];
    // LETTER = 612 x 792 points  (8.5 in x 11 in at 72 pt/in)
    const doc = new PDFDocument({ size: 'LETTER', margins: { top: 0, bottom: 0, left: 0, right: 0 } });

    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = 612, H = 792;
    const NAVY = '#0d1f5c';
    const GOLD = '#c9a84c';
    const LGOLD = '#f8f4e4';

    // ── White background ─────────────────────────────────────────
    doc.rect(0, 0, W, H).fill('#ffffff');

    // ── Double gold border ───────────────────────────────────────
    doc.rect(20, 20, W - 40, H - 40).lineWidth(3).strokeColor(GOLD).stroke();
    doc.rect(30, 30, W - 60, H - 60).lineWidth(0.75).strokeColor(GOLD).stroke();

    // ── Navy corner accent squares ───────────────────────────────
    [[20, 20], [W - 28, 20], [20, H - 28], [W - 28, H - 28]]
      .forEach(([x, y]) => doc.rect(x, y, 8, 8).fillColor(NAVY).fill());

    // ── Logo circle (M centred) ──────────────────────────────────
    doc.circle(W / 2, 84, 28).fillColor(NAVY).fill();
    doc.circle(W / 2, 84, 28).lineWidth(2.5).strokeColor(GOLD).stroke();
    doc.circle(W / 2, 84, 21).lineWidth(0.5).strokeColor(GOLD).stroke();
    // Centre "M" inside the circle: fontSize 22, vertically offset by half cap-height (~8pt)
    doc.font('Helvetica-Bold').fontSize(22).fillColor(GOLD);
    doc.text('M', W / 2 - 28, 76, { width: 56, align: 'center' });

    // ── Company heading ──────────────────────────────────────────
    doc.font('Helvetica-Bold').fontSize(10).fillColor(NAVY);
    doc.text('MAA PRANAAM FORTUNE LLP', 0, 120, { align: 'center', width: W, characterSpacing: 3 });
    doc.font('Helvetica').fontSize(13).fillColor(GOLD);
    doc.text('Partner Network', 0, 138, { align: 'center', width: W, characterSpacing: 1 });

    // ── Gold double rule ─────────────────────────────────────────
    doc.moveTo(80, 166).lineTo(W - 80, 166).lineWidth(1.5).strokeColor(GOLD).stroke();
    doc.moveTo(80, 169).lineTo(W - 80, 169).lineWidth(0.3).strokeColor(GOLD).stroke();

    // ── Small diamond helper ─────────────────────────────────────
    const diamond = (cx, cy, s) =>
      doc.save().translate(cx, cy)
        .moveTo(0, -s).lineTo(s, 0).lineTo(0, s).lineTo(-s, 0).closePath()
        .fillColor(GOLD).fill().restore();

    diamond(W / 2 - 16, 182, 3);
    diamond(W / 2, 182, 5);
    diamond(W / 2 + 16, 182, 3);

    // ── Certificate title ────────────────────────────────────────
    doc.font('Times-Bold').fontSize(26).fillColor(NAVY);
    doc.text('CERTIFICATE OF ONBOARDING', 0, 198, { align: 'center', width: W, characterSpacing: 2 });

    // ── Decorative divider with centre diamond ───────────────────
    doc.moveTo(100, 235).lineTo(W / 2 - 14, 235).lineWidth(1).strokeColor(GOLD).stroke();
    diamond(W / 2, 235, 6);
    doc.moveTo(W / 2 + 14, 235).lineTo(W - 100, 235).lineWidth(1).strokeColor(GOLD).stroke();

    // ── Italic subtitle ──────────────────────────────────────────
    doc.font('Times-Italic').fontSize(14).fillColor('#666666');
    doc.text('This is to proudly certify that', 0, 253, { align: 'center', width: W });

    // ── Partner / Agent name ─────────────────────────────────────
    doc.font('Times-Bold').fontSize(36).fillColor(NAVY);
    doc.text(agentName, 60, 278, { align: 'center', width: W - 120 });

    // ── Gold underline beneath name ──────────────────────────────
    doc.moveTo(150, 326).lineTo(W - 150, 326).lineWidth(2).strokeColor(GOLD).stroke();

    // ── Description paragraph ────────────────────────────────────
    doc.font('Times-Roman').fontSize(13).fillColor('#444444');
    doc.text(
      'has been successfully onboarded as an authorised Partner of Maa Pranaam Fortune LLP\n' +
      'and is hereby recognised as a trusted member of our Partner Network,\n' +
      'entitled to all associated rights and privileges.',
      80, 342, { align: 'center', width: W - 160, lineGap: 3 }
    );

    // ── Details box ──────────────────────────────────────────────
    const BX = 156, BY = 418, BW = 300, BH = 99;
    doc.rect(BX, BY, BW, BH).fillColor(LGOLD).fill();
    doc.rect(BX, BY, BW, BH).lineWidth(0.75).strokeColor(GOLD).stroke();

    const detailRows = [
      ['CERTIFICATE NO.', certId],
      ['PARTNER ID', `#${String(agentId).padStart(5, '0')}`],
      ['DATE OF ONBOARDING', dateStr],
    ];
    let ry = BY + 12;
    detailRows.forEach(([label, val], i) => {
      doc.font('Helvetica').fontSize(8).fillColor('#999999');
      doc.text(label, BX + 14, ry, { width: 120 });
      doc.font('Helvetica-Bold').fontSize(10).fillColor(NAVY);
      doc.text(val, BX + 14, ry, { align: 'right', width: BW - 28 });
      ry += 29;
      if (i < 2)
        doc.moveTo(BX + 10, ry - 4).lineTo(BX + BW - 10, ry - 4).lineWidth(0.3).strokeColor('#e0c870').stroke();
    });

    // ── Signature lines ──────────────────────────────────────────
    const SLY = 546;
    // Left
    doc.moveTo(90, SLY).lineTo(230, SLY).lineWidth(0.75).strokeColor('#cccccc').stroke();
    doc.font('Helvetica-Bold').fontSize(10).fillColor(NAVY);
    doc.text('Director Operations', 90, SLY + 7, { width: 140, align: 'center' });
    doc.font('Helvetica').fontSize(9).fillColor('#888888');
    doc.text('Maa Pranaam Fortune LLP', 90, SLY + 21, { width: 140, align: 'center' });
    // Right
    doc.moveTo(382, SLY).lineTo(522, SLY).lineWidth(0.75).strokeColor('#cccccc').stroke();
    doc.font('Helvetica-Bold').fontSize(10).fillColor(NAVY);
    doc.text('Partner Relations', 382, SLY + 7, { width: 140, align: 'center' });
    doc.font('Helvetica').fontSize(9).fillColor('#888888');
    doc.text('Maa Pranaam Fortune LLP', 382, SLY + 21, { width: 140, align: 'center' });

    // ── Bottom ornaments ─────────────────────────────────────────
    diamond(W / 2 - 16, 634, 3);
    diamond(W / 2, 634, 5);
    diamond(W / 2 + 16, 634, 3);

    // ── Bottom double rule ───────────────────────────────────────
    doc.moveTo(80, 648).lineTo(W - 80, 648).lineWidth(0.3).strokeColor(GOLD).stroke();
    doc.moveTo(80, 651).lineTo(W - 80, 651).lineWidth(1.5).strokeColor(GOLD).stroke();

    // ── Footer text ──────────────────────────────────────────────
    doc.font('Helvetica-Bold').fontSize(10).fillColor(NAVY);
    doc.text('MAA PRANAAM FORTUNE LLP  -  Trusted Insurance Partners', 0, 668, { align: 'center', width: W, characterSpacing: 1 });
    doc.font('Helvetica').fontSize(8).fillColor('#888888');
    doc.text(
      `Ref: ${refCode}   |   System-generated certificate - valid without physical signature`,
      0, 686, { align: 'center', width: W }
    );

    doc.end();
  });

exports.sendOnboardingCertificate = async ({ to, agentName, agentId }) => {
  if (!to) throw new Error('Recipient email address is required');

  const { transporter: mailer, from } = getTransporter();

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const dateStr = `${pad(now.getDate())} ${now.toLocaleString('en-IN', { month: 'long' })} ${now.getFullYear()}`;
  const certId = `PP-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${String(agentId).padStart(5, '0')}`;
  const refCode = uuidv4().split('-')[0].toUpperCase();
  const displayName = agentName || 'Partner';

  const pdfBuffer = await generateCertificatePdf({ agentName: displayName, agentId, certId, dateStr, refCode });

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f0f4f8;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f4f8;padding:40px 20px;">
  <tr><td align="center">
    <table width="560" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e0c870;">
      <tr><td style="background-color:#0d1f5c;padding:28px 40px;text-align:center;">
        <div style="width:52px;height:52px;line-height:52px;background-color:#0d1f5c;border:2.5px solid #c9a84c;border-radius:50%;margin:0 auto 14px;text-align:center;font-size:24px;font-weight:bold;font-family:Arial,sans-serif;color:#c9a84c;">M</div>
        <div style="color:#c9a84c;font-size:10px;letter-spacing:4px;font-weight:bold;">MAA PRANAAM FORTUNE LLP</div>
        <div style="color:#ffffff;font-size:14px;letter-spacing:1px;margin-top:4px;">Partner Network</div>
      </td></tr>
      <tr><td style="background-color:#c9a84c;height:3px;font-size:0;">&nbsp;</td></tr>
      <tr><td style="padding:40px 48px;text-align:center;">
        <p style="font-size:22px;font-weight:bold;color:#0d1f5c;margin:0 0 8px;letter-spacing:1px;">Congratulations, ${displayName}!</p>
        <p style="font-size:15px;color:#555555;margin:0 0 28px;line-height:1.7;">You have been <strong>successfully onboarded</strong> as an authorised Partner of <strong style="color:#0d1f5c;">Maa Pranaam Fortune LLP</strong>. Your official partner certificate is attached to this email.</p>
        <table align="center" cellpadding="0" cellspacing="0" style="background-color:#f8f4e4;border:1px solid #e0c870;border-radius:6px;min-width:340px;margin-bottom:28px;">
          <tr><td style="padding:12px 24px;border-bottom:1px solid #e0c870;">
            <table width="100%" cellpadding="0" cellspacing="0"><tr>
              <td style="font-size:11px;color:#999;text-transform:uppercase;letter-spacing:1px;">Certificate No.</td>
              <td style="font-size:13px;font-weight:bold;color:#0d1f5c;text-align:right;">${certId}</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:12px 24px;border-bottom:1px solid #e0c870;">
            <table width="100%" cellpadding="0" cellspacing="0"><tr>
              <td style="font-size:11px;color:#999;text-transform:uppercase;letter-spacing:1px;">Partner ID</td>
              <td style="font-size:13px;font-weight:bold;color:#0d1f5c;text-align:right;">#${String(agentId).padStart(5, '0')}</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:12px 24px;">
            <table width="100%" cellpadding="0" cellspacing="0"><tr>
              <td style="font-size:11px;color:#999;text-transform:uppercase;letter-spacing:1px;">Date of Onboarding</td>
              <td style="font-size:13px;font-weight:bold;color:#0d1f5c;text-align:right;">${dateStr}</td>
            </tr></table>
          </td></tr>
        </table>
        <p style="font-size:14px;color:#666666;margin:0;line-height:1.7;">Welcome to the Maa Pranaam Fortune LLP Partner Network. We look forward to a long and prosperous partnership with you.</p>
      </td></tr>
      <tr><td style="background-color:#c9a84c;height:3px;font-size:0;">&nbsp;</td></tr>
      <tr><td style="background-color:#0d1f5c;padding:18px 40px;text-align:center;">
        <p style="color:#c9a84c;margin:0 0 4px;font-size:12px;letter-spacing:1px;font-weight:bold;">MAA PRANAAM FORTUNE LLP &mdash; Trusted Insurance Partners</p>
        <p style="color:#8899cc;margin:0;font-size:10px;">Ref: ${refCode} &nbsp;|&nbsp; System-generated certificate</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    `Dear ${displayName},`,
    '',
    'Congratulations! You have been successfully onboarded as an authorised Partner of Maa Pranaam Fortune LLP.',
    '',
    `Certificate No.: ${certId}`,
    `Partner ID    : #${String(agentId).padStart(5, '0')}`,
    `Date          : ${dateStr}`,
    '',
    'Your official partner certificate (PDF) is attached to this email.',
    '',
    'Regards,',
    'Maa Pranaam Fortune LLP - Partner Relations',
  ].join('\n');

  return mailer.sendMail({
    from,
    to,
    subject: `Welcome to Maa Pranaam Fortune LLP - Your Partner Onboarding Certificate (${certId})`,
    text,
    html,
    attachments: [
      {
        filename: `Partner-Certificate-${certId}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
};

exports.sendBulkLeadMail = async ({
  to,
  agentName,
  agentId,
  fileName,
  documentPath,
  uploadDate,
  uuid,
  numberOfTravellers,
  pdfBuffer,
}) => {
  if (!to) throw new Error('Recipient email address is required');

  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error('Policy PDF attachment is required');
  }

  const { transporter: mailer, from } = getTransporter();
  const displayName = agentName || 'Agent';
  const refUUID = uuid || 'N/A';
  const displayFile = fileName || 'Document';
  const displayPath = documentPath || 'N/A';
  const displayAgentId = agentId ? `#${String(agentId).padStart(5, '0')}` : 'N/A';
  const displayDate = uploadDate
    ? new Date(uploadDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
    : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  const displayTravellers = numberOfTravellers != null ? String(numberOfTravellers) : 'N/A';

  return mailer.sendMail({
    from,
    to,
    subject: `Bulk Lead Upload Confirmed - ${displayFile} (Ref: ${refUUID})`,
    text: [
      `Dear ${displayName},`,
      '',
      'Your bulk policy lead document has been successfully uploaded and recorded.',
      `Reference UUID      : ${refUUID}`,
      `Agent ID            : ${displayAgentId}`,
      `Number of Travellers: ${displayTravellers}`,
      `Upload Date         : ${displayDate}`,
      '',
      'Please find the policy invoice attached.',
      '',
      'Regards,',
      'Maa Pranaam Fortune LLP',
    ].join('\n'),
    html: `
      <p>Dear ${displayName},</p>
      <p>Your bulk policy lead document has been successfully uploaded and recorded.</p>
      <p><strong>Reference UUID:</strong> ${refUUID}</p>
      <p><strong>Agent ID:</strong> ${displayAgentId}</p>
      <p><strong>Number of Travellers:</strong> ${displayTravellers}</p>
      <p><strong>Upload Date:</strong> ${displayDate}</p>
      <p>Please find the policy invoice attached.</p>
      <p>Regards,<br/>Maa Pranaam Fortune LLP</p>
    `,
    attachments: [
      {
        filename: `invoice-${refUUID}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
};

exports.sendPolicyMail = async ({
  to,
  customerName,
  agentId,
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
  const displayAgentId = agentId ? `#${String(agentId).padStart(5, '0')}` : 'N/A';

  return mailer.sendMail({
    from,
    to,
    subject: `Your Travel Insurance Invoice - ${safePolicyNumber}`,
    text: [
      `Dear ${displayName},`,
      '',
      'Please find your travel insurance invoice attached with this email.',
      `Reference Number: ${policyNumber || 'N/A'}`,
      `UUID            : ${uuid || 'N/A'}`,
      `Agent ID        : ${displayAgentId}`,
      '',
      'Regards,',
      'Maa Pranaam Fortune LLP',
    ].join('\n'),
    html: `
      <p>Dear ${displayName},</p>
      <p>Please find your travel insurance invoice attached with this email.</p>
      <p><strong>Reference Number:</strong> ${policyNumber || 'N/A'}</p>
      <p><strong>UUID:</strong> ${uuid || 'N/A'}</p>
      <p><strong>Agent ID:</strong> ${displayAgentId}</p>
      <p>Regards,<br/>Maa Pranaam Fortune LLP</p>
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
