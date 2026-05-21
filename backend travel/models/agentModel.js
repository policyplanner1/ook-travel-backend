const db = require('../config/db');
const authModel = require('./authModel');

const TABLE_NAME = 'travel_posp_agents';

let bankDetailsReadyPromise;

exports.saveBankDetails = async ({
  agentId,
  accountHolderName,
  accountNumber,
  bankName,
  branchName,
  ifscCode,
  panCardNumber,
}) => {

  const [result] = await db.execute(
    `UPDATE ${TABLE_NAME}
     SET account_holder_name = ?,
         account_number = ?,
         bank_name = ?,
         branch_name = ?,
         ifsc_code = ?,
         pan_card_number = ?
     WHERE id = ?`,
    [
      accountHolderName,
      accountNumber,
      bankName,
      branchName,
      ifscCode,
      panCardNumber,
      agentId,
    ]
  );

  return result.affectedRows;
};

exports.saveProfilePicture = async ({ agentId, profilePicUrl }) => {
  await authModel.ensureProfilePicColumn();

  const [result] = await db.execute(
    `UPDATE ${TABLE_NAME}
     SET profile_pic_url = ?
     WHERE id = ?`,
    [profilePicUrl, agentId]
  );

  return result.affectedRows;
};

exports.updateAgentDetails = async ({ agentId, fullName, email, phoneNumber }) => {
  const [result] = await db.execute(
    `UPDATE ${TABLE_NAME}
     SET full_name = ?,
         email = ?,
         phone_number = ?
     WHERE id = ?`,
    [fullName, email, phoneNumber, agentId]
  );

  return result.affectedRows;
};

exports.getAgentBankDetailsById = async (agentId) => {

  const [rows] = await db.execute(
    `SELECT
       id,
       full_name,
       email,
       phone_number,
       profile_pic_url,
       account_holder_name,
       account_number,
       bank_name,
       branch_name,
       ifsc_code,
       pan_card_number,
       created_at,
       updated_at
     FROM ${TABLE_NAME}
     WHERE id = ?
     LIMIT 1`,
    [agentId]
  );

  return rows[0] || null;
};
