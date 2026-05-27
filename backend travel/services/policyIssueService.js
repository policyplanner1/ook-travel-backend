const crypto = require('crypto');
const PDFDocument = require('pdfkit');
const policyIssueModel = require('../models/policyIssueModel');
const { sendPolicyMail, sendBulkLeadMail } = require('./mailService');

const generateTenDigitUUID = () => String(crypto.randomInt(1000000000, 10000000000));

const firstNonEmpty = (...values) => values.find((value) => typeof value === 'string' && value.trim());

const buildCustomerName = (details = {}) => (
  firstNonEmpty(
    details.fullName,
    details.fullname,
    [details.firstName, details.middleName, details.lastName].filter(Boolean).join(' ').trim(),
    [details.firstname, details.middlename, details.lastname].filter(Boolean).join(' ').trim(),
    details.name
  ) || 'Customer'
);

const extractEmailAddress = ({ travellerDetails = {}, quoteDetails = {} }) => (
  firstNonEmpty(
    travellerDetails.email,
    travellerDetails.Email,
    travellerDetails.mail,
    travellerDetails.userEmail,
    quoteDetails.email,
    quoteDetails.Email
  ) || null
);

const formatDateValue = (value) => {
  if (!value) return 'N/A';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString('en-GB');
};

const formatCurrency = (value) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return 'INR 0.00';
  return `INR ${numericValue.toFixed(2)}`;
};

const extractTravelDates = (quoteDetails = {}, travellerDetails = {}) => ({
  fromDate: firstNonEmpty(
    quoteDetails.fromDate,
    quoteDetails.startDate,
    travellerDetails.fromDate,
    travellerDetails.startDate
  ),
  toDate: firstNonEmpty(
    quoteDetails.toDate,
    quoteDetails.endDate,
    travellerDetails.toDate,
    travellerDetails.endDate
  ),
});

const buildInvoicePdfBase64 = async ({ issueRecord, allRecords }) => new Promise((resolve, reject) => {
  const travellerDetails = issueRecord.traveller_details || {};
  const quoteDetails = issueRecord.quote_details || {};
  const payment = issueRecord.payment || {};
  const { fromDate, toDate } = extractTravelDates(quoteDetails, travellerDetails);
  const customerName = buildCustomerName(travellerDetails);
  const email = extractEmailAddress({ travellerDetails, quoteDetails }) || 'N/A';
  const mobile = travellerDetails.phone || 'N/A';
  const paymentStatus = firstNonEmpty(
    payment.status,
    payment.paymentStatus,
    issueRecord.payment_status
  ) || 'PAID';

  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  const chunks = [];

  doc.on('data', (chunk) => chunks.push(chunk));
  doc.on('end', () => resolve(Buffer.concat(chunks).toString('base64')));
  doc.on('error', reject);

  doc.fontSize(22).text('OoK Travel Invoice', { align: 'center' });
  doc.moveDown(1.2);

  doc.fontSize(11);
  doc.text(`Invoice Date: ${formatDateValue(issueRecord.created_at)}`);
  doc.text(`Invoice Number: INV-${issueRecord.uuid}-${issueRecord.id}`);
  doc.text(`Reference UUID: ${issueRecord.uuid}`);
  doc.moveDown();

  doc.fontSize(14).text('Bill To');
  doc.fontSize(11);
  doc.text(`Customer Name: ${customerName}`);
  doc.text(`Email: ${email}`);
  doc.text(`Mobile: ${mobile}`);
  doc.moveDown();

  const travellers = travellerDetails.travellers;
  const numberOfTravellers = travellers?.Adults ?? travellers?.adults ?? null;

  doc.fontSize(14).text('Trip Details');
  doc.fontSize(11);
  doc.text(`Travel Start Date: ${formatDateValue(fromDate)}`);
  doc.text(`Travel End Date: ${formatDateValue(toDate)}`);
  doc.text(`Number of Days: ${issueRecord.no_of_days ?? 'N/A'}`);
  doc.text(`Number of Travellers: ${numberOfTravellers ?? 'N/A'}`);
  doc.moveDown();

  doc.fontSize(14).text('Payment Summary');
  doc.fontSize(11);
  doc.text(`Premium Amount: ${formatCurrency(issueRecord.premium)}`);
  doc.text(`Payment Status: ${paymentStatus}`);
  doc.text(`Payment Reference: ${firstNonEmpty(payment.transactionId, payment.referenceNo, payment.txnId) || 'N/A'}`);
  doc.moveDown();

  doc.fontSize(14).text('Description');
  doc.fontSize(11);
  doc.text(`Travel insurance invoice for ${customerName}. This invoice is generated from the saved policy issue record and can be used as a payment reference.`);
  doc.moveDown(2);

  doc.text('Regards,');
  doc.text('Policy Planner');
  doc.end();
});

const getPolicyPdfBuffer = async (uuid) => {
  if (!uuid) {
    throw new Error('uuid is required to send invoice email');
  }

  const issueRecords = await policyIssueModel.getPolicyIssuesByUUID(uuid);
  if (!issueRecords.length) {
    throw new Error('Policy issue details not found for this uuid');
  }

  const latestRecord = issueRecords[0];
  const cachedInvoiceBase64 = latestRecord.invoice_pdf;

  if (cachedInvoiceBase64) {
    return Buffer.from(cachedInvoiceBase64.replace(/^data:application\/pdf;base64,/, ''), 'base64');
  }

  const invoiceBase64 = await buildInvoicePdfBase64({
    issueRecord: latestRecord,
    allRecords: issueRecords,
  });

  await policyIssueModel.updatePolicyIssueInvoicePdf({
    id: latestRecord.id,
    invoicePdf: invoiceBase64,
  });

  return Buffer.from(invoiceBase64, 'base64');
};

exports.getInvoicePdfBufferByUUID = async (uuid) => {
  if (!uuid) {
    throw new Error('uuid is required');
  }

  return getPolicyPdfBuffer(uuid);
};

const sendPolicyMailForRecord = async ({ record, travellerDetails, quoteDetails }) => {
  const to = extractEmailAddress({ travellerDetails, quoteDetails });

  if (!to) {
    return {
      sent: false,
      skipped: true,
      reason: 'Customer email address not found',
    };
  }

  const pdfBuffer = await getPolicyPdfBuffer(record.uuid);
  const customerName = buildCustomerName(travellerDetails);

  const mailInfo = await sendPolicyMail({
    to,
    customerName,
    agentId: record.agent_id || null,
    policyNumber: record.uuid,
    uuid: record.uuid,
    pdfBuffer,
  });

  return {
    sent: true,
    skipped: false,
    to,
    policyNumber: record.uuid,
    messageId: mailInfo.messageId || null,
  };
};

const resolveUUID = async (uuid) => {
  if (uuid) {
    return String(uuid);
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const generatedUUID = generateTenDigitUUID();
    const exists = await policyIssueModel.existsByUUID(generatedUUID);
    if (!exists) {
      return generatedUUID;
    }
  }

  throw new Error('Failed to generate unique 10 digit uuid');
};

exports.savePolicyIssue = async (payload) => {
  const {
    uuid,
    agent_id: agentId,
    no_of_days: noOfDays,
    premium,
    product,
    lead_type: leadType,
    file,
    quoteDetails,
    travellerDetails,
    payment,
  } = payload;

  const parseIfString = (value) => {
    if (typeof value === 'string') {
      try { return JSON.parse(value); } catch { return value; }
    }
    return value;
  };

  const parsedTravellerDetails = parseIfString(travellerDetails);
  const parsedQuoteDetails = parseIfString(quoteDetails);
  const parsedPayment = parseIfString(payment);

  const numericPremium = Number(premium);
  if (!Number.isFinite(numericPremium) || numericPremium < 0) {
    throw new Error('premium must be a valid number greater than or equal to 0');
  }

  if (!parsedTravellerDetails || typeof parsedTravellerDetails !== 'object') {
    throw new Error('travellerDetails is required and must be an object');
  }

  const resolvedLeadType = leadType || 'individual';
  const documentPath = file ? `/uploads/policy-issue/bulk/${file.filename}` : null;

  const finalUUID = await resolveUUID(uuid);
  const numericAgentId = agentId == null || agentId === '' ? null : Number(agentId);

  if (numericAgentId !== null && !Number.isInteger(numericAgentId)) {
    throw new Error('agent_id must be a valid integer');
  }

  const insertId = await policyIssueModel.createPolicyIssue({
    uuid: finalUUID,
    agentId: numericAgentId,
    noOfDays: noOfDays ?? null,
    premium: numericPremium.toFixed(2),
    product,
    leadType: resolvedLeadType,
    documentPath,
    quoteDetails: parsedQuoteDetails || null,
    travellerDetails: parsedTravellerDetails,
    payment: parsedPayment || null,
  });

  const record = await policyIssueModel.getPolicyIssueById(insertId);
  let emailStatus;

  try {
    if (resolvedLeadType === 'bulk') {
      const to = extractEmailAddress({ travellerDetails: parsedTravellerDetails, quoteDetails: parsedQuoteDetails });
      if (!to) {
        emailStatus = { sent: false, skipped: true, reason: 'Customer email address not found' };
      } else {
        const numberOfTravellers = parsedTravellerDetails?.travellers?.Adults
          ?? parsedTravellerDetails?.travellers?.adults
          ?? null;
        const bulkPdfBuffer = await getPolicyPdfBuffer(record.uuid);
        const mailInfo = await sendBulkLeadMail({
          to,
          agentName: record.agent_name || null,
          agentId: record.agent_id || null,
          fileName: file ? (file.originalname || file.filename) : null,
          documentPath,
          uploadDate: record.created_at,
          uuid: record.uuid,
          numberOfTravellers,
          pdfBuffer: bulkPdfBuffer,
        });
        emailStatus = { sent: true, skipped: false, to, messageId: mailInfo.messageId || null };
      }
    } else {
      emailStatus = await sendPolicyMailForRecord({
        record,
        travellerDetails: parsedTravellerDetails,
        quoteDetails: parsedQuoteDetails,
      });
    }
  } catch (error) {
    emailStatus = {
      sent: false,
      skipped: false,
      reason: error.message,
    };
  }

  return {
    record,
    emailStatus,
  };
};

exports.saveBulkDocument = async (payload) => {
  const {
    agent_id: agentId,
    file,
  } = payload;

  if (!file) {
    throw new Error('document file is required');
  }

  const numericAgentId = agentId == null || agentId === '' ? null : Number(agentId);
  if (numericAgentId !== null && !Number.isInteger(numericAgentId)) {
    throw new Error('agent_id must be a valid integer');
  }

  const insertId = await policyIssueModel.createBulkDocument({
    agentId: numericAgentId,
    fileName: file.originalname || file.filename,
    fileType: file.mimetype || 'application/octet-stream',
    url: `/uploads/policy-issue/bulk/${file.filename}`,
  });

  return policyIssueModel.getBulkDocumentById(insertId);
};

exports.getAllBulkDocuments = async () => policyIssueModel.getAllBulkDocuments();

exports.updatePolicyIssuePayment = async ({ id, payment }) => {
  if (!id) {
    throw new Error('id is required');
  }

  if (payment === undefined) {
    throw new Error('payment is required');
  }

  const affectedRows = await policyIssueModel.updatePolicyIssuePayment({ id, payment });
  if (!affectedRows) {
    return null;
  }

  return policyIssueModel.getPolicyIssueById(id);
};

exports.getPolicyIssueById = async (id) => {
  if (!id) {
    throw new Error('id is required');
  }

  return policyIssueModel.getPolicyIssueById(id);
};

exports.getPolicyIssuesByUUID = async (uuid) => {
  if (!uuid) {
    throw new Error('uuid is required');
  }

  return policyIssueModel.getPolicyIssuesByUUID(uuid);
};

exports.getPremiumByAgentId = async (agentId) => {
  const numericAgentId = Number(agentId);

  if (!Number.isInteger(numericAgentId) || numericAgentId <= 0) {
    throw new Error('agent_id must be a valid integer');
  }

  const records = await policyIssueModel.getPolicyIssuesByAgentId(numericAgentId);
  const recordsWithCommission = records.map((record) => {
    const premiumAmount = Number(record.premium || 0);
    const commissionAmount = Number((premiumAmount * 0.25).toFixed(2));

    return {
      ...record,
      premium_amount: premiumAmount,
      commission_percentage: 25,
      commission_amount: commissionAmount,
    };
  });

  const totalPremium = recordsWithCommission.reduce((sum, record) => sum + Number(record.premium_amount || 0), 0);
  const totalCommission = recordsWithCommission.reduce((sum, record) => sum + Number(record.commission_amount || 0), 0);

  return {
    agent_id: numericAgentId,
    total_premium: Number(totalPremium.toFixed(2)),
    commission_percentage: 25,
    total_commission: Number(totalCommission.toFixed(2)),
    total_policies: recordsWithCommission.length,
    records: recordsWithCommission,
  };
};

exports.getPolicyIssuesByAgentId = async (agentId) => {
  const numericAgentId = Number(agentId);

  if (!Number.isInteger(numericAgentId) || numericAgentId <= 0) {
    throw new Error('agent_id must be a valid positive integer');
  }

  return policyIssueModel.getPolicyIssuesByAgentId(numericAgentId);
};

exports.getAllPolicyIssues = async () => policyIssueModel.getAllPolicyIssues();
