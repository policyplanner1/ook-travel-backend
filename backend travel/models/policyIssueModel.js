const db = require('../config/db');

const TABLE_NAME = 'travel_policy_issue_details';
const BULK_DOCUMENT_TABLE_NAME = 'travel_policy_issue_bulk_documents';
const AGENT_TABLE_NAME = 'travel_posp_agents';

let tableReadyPromise;

const BASE_SELECT = `
  SELECT
    p.id,
    p.uuid,
    p.agent_id,
    a.full_name AS agent_name,
    p.no_of_days,
    p.premium,
    p.product,
    p.lead_type,
    p.document_path,
    p.quote_details,
    p.traveller_details,
    p.payment,
    p.invoice_pdf,
    p.created_at,
    p.updated_at
  FROM ${TABLE_NAME} p
  LEFT JOIN ${AGENT_TABLE_NAME} a ON a.id = p.agent_id
`;

const safeParse = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch (_error) {
    return value;
  }
};

const ensureTable = async () => {
  if (!tableReadyPromise) {
    tableReadyPromise = (async () => {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
          id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          uuid VARCHAR(100) NULL,
          agent_id INT NULL,
          no_of_days INT NULL,
          premium DECIMAL(12,2) NOT NULL DEFAULT 0.00,
          product VARCHAR(255) NULL,
          lead_type VARCHAR(50) NULL DEFAULT 'individual',
          document_path VARCHAR(500) NULL,
          quote_details LONGTEXT NULL,
          traveller_details LONGTEXT NULL,
          payment LONGTEXT NULL,
          invoice_pdf LONGTEXT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_${TABLE_NAME}_uuid (uuid)
        )
      `);

      await db.execute(`
        ALTER TABLE ${TABLE_NAME}
          ADD COLUMN IF NOT EXISTS lead_type VARCHAR(50) NULL DEFAULT 'individual',
          ADD COLUMN IF NOT EXISTS document_path VARCHAR(500) NULL
      `);
    })();
  }

  await tableReadyPromise;
 

  await db.execute(`
    CREATE TABLE IF NOT EXISTS ${BULK_DOCUMENT_TABLE_NAME} (
      id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      agent_id INT NULL,
      file_name VARCHAR(255) NOT NULL,
      file_type VARCHAR(150) NOT NULL,
      url VARCHAR(500) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_${BULK_DOCUMENT_TABLE_NAME}_agent_id (agent_id)
    )
  `);
};

exports.createPolicyIssue = async ({
  uuid,
  agentId,
  noOfDays,
  premium,
  product,
  leadType,
  documentPath,
  quoteDetails,
  travellerDetails,
  payment,
}) => {
  await ensureTable();

  const [result] = await db.execute(
    `INSERT INTO ${TABLE_NAME} (uuid, agent_id, no_of_days, premium, product, lead_type, document_path, quote_details, traveller_details, payment)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      uuid || null,
      agentId ?? null,
      noOfDays ?? null,
      premium,
      product || null,
      leadType || 'individual',
      documentPath || null,
      quoteDetails ? JSON.stringify(quoteDetails) : null,
      travellerDetails ? JSON.stringify(travellerDetails) : null,
      payment ? JSON.stringify(payment) : null,
    ]
  );

  return result.insertId;
};

exports.existsByUUID = async (uuid) => {
  await ensureTable();

  const [rows] = await db.execute(
    `SELECT id
     FROM ${TABLE_NAME}
     WHERE uuid = ?
     LIMIT 1`,
    [uuid]
  );

  return rows.length > 0;
};

exports.updatePolicyIssuePayment = async ({ id, payment }) => {
  await ensureTable();

  const [result] = await db.execute(
    `UPDATE ${TABLE_NAME}
     SET payment = ?
     WHERE id = ?`,
    [payment ? JSON.stringify(payment) : null, id]
  );

  return result.affectedRows;
};

exports.updatePolicyIssueInvoicePdf = async ({ id, invoicePdf }) => {
  await ensureTable();

  const [result] = await db.execute(
    `UPDATE ${TABLE_NAME}
     SET invoice_pdf = ?
     WHERE id = ?`,
    [invoicePdf || null, id]
  );

  return result.affectedRows;
};

exports.getPolicyIssueById = async (id) => {
  await ensureTable();

  const [rows] = await db.execute(
    `${BASE_SELECT}
     WHERE p.id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows.length) return null;

  const row = rows[0];
  return {
    ...row,
    quote_details: safeParse(row.quote_details),
    traveller_details: safeParse(row.traveller_details),
    payment: safeParse(row.payment),
  };
};

exports.getPolicyIssuesByUUID = async (uuid) => {
  await ensureTable();

  const [rows] = await db.execute(
    `${BASE_SELECT}
     WHERE p.uuid = ?
     ORDER BY p.id DESC`,
    [uuid]
  );

  return rows.map((row) => ({
    ...row,
    quote_details: safeParse(row.quote_details),
    traveller_details: safeParse(row.traveller_details),
    payment: safeParse(row.payment),
  }));
};

exports.getPolicyIssuesByAgentId = async (agentId) => {
  await ensureTable();

  const [rows] = await db.execute(
    `${BASE_SELECT}
     WHERE p.agent_id = ?
     ORDER BY p.id DESC`,
    [agentId]
  );

  return rows.map((row) => ({
    ...row,
    quote_details: safeParse(row.quote_details),
    traveller_details: safeParse(row.traveller_details),
    payment: safeParse(row.payment),
  }));
};

exports.getAllPolicyIssues = async () => {
  await ensureTable();

  const [rows] = await db.execute(
    `${BASE_SELECT}
     ORDER BY p.id DESC`
  );

  return rows.map((row) => ({
    ...row,
    quote_details: safeParse(row.quote_details),
    traveller_details: safeParse(row.traveller_details),
    payment: safeParse(row.payment),
  }));
};

exports.createBulkDocument = async ({ agentId, fileName, fileType, url }) => {
  await ensureTable();

  const [result] = await db.execute(
    `INSERT INTO ${BULK_DOCUMENT_TABLE_NAME} (agent_id, file_name, file_type, url)
     VALUES (?, ?, ?, ?)`,
    [agentId ?? null, fileName, fileType, url]
  );

  return result.insertId;
};

exports.getBulkDocumentById = async (id) => {
  await ensureTable();

  const [rows] = await db.execute(
    `SELECT
      d.id,
      d.agent_id,
      a.full_name AS agent_name,
      d.file_name AS fileName,
      d.file_type AS fileType,
      d.url,
      d.created_at,
      d.updated_at
     FROM ${BULK_DOCUMENT_TABLE_NAME} d
     LEFT JOIN ${AGENT_TABLE_NAME} a ON a.id = d.agent_id
     WHERE d.id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

exports.getAllBulkDocuments = async () => {
  await ensureTable();

  const [rows] = await db.execute(
    `SELECT
      d.id,
      d.agent_id,
      a.full_name AS agent_name,
      d.file_name AS fileName,
      d.file_type AS fileType,
      d.url,
      d.created_at,
      d.updated_at
     FROM ${BULK_DOCUMENT_TABLE_NAME} d
     LEFT JOIN ${AGENT_TABLE_NAME} a ON a.id = d.agent_id
     ORDER BY d.id DESC`
  );

  return rows;
};
