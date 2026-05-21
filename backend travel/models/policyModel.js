const pool = require('../config/db');

exports.getPaymentResByUUID = async (uuid) => {
  const [rows] = await pool.query(
    'SELECT payment_res FROM travel_req_res WHERE uuid = ? LIMIT 1',
    [uuid]
  );
  return rows.length ? rows[0].payment_res : null;
};

exports.getPolicyResByUUID = async (uuid) => {
  const [rows] = await pool.query(
    'SELECT policy_res FROM travel_req_res WHERE uuid = ? LIMIT 1',
    [uuid]
  );
  return rows.length ? rows[0].policy_res : null;
};

exports.updatePolicyResByUUID = async (uuid, base64Pdf) => {
  await pool.query(
    'UPDATE travel_req_res SET policy_res = ? WHERE uuid = ?',
    [base64Pdf, uuid]
  );
};

// models/policyModel.js
exports.getProposalReqByUUID = async (uuid) => {
  const [rows] = await pool.query(
    'SELECT proposal_req FROM travel_req_res WHERE uuid = ? LIMIT 1',
    [uuid]
  );
  return rows.length ? rows[0].proposal_req : null;
};
