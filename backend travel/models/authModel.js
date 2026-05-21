const db = require('../config/db');

const TABLE_NAME = 'travel_posp_agents';
const OTP_TABLE_NAME = 'otp_verifications';

exports.ensureAuthTable = async () => {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      id INT NOT NULL AUTO_INCREMENT,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(150) NOT NULL,
      phone_number VARCHAR(20) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      profile_pic_url VARCHAR(500) DEFAULT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY unique_email (email),
      UNIQUE KEY unique_phone_number (phone_number)
    )
  `);

  await exports.ensureProfilePicColumn();
};

exports.ensureProfilePicColumn = async () => {
  const [rows] = await db.execute(
    `
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        AND COLUMN_NAME = 'profile_pic_url'
      LIMIT 1
    `,
    [TABLE_NAME]
  );

  if (rows.length > 0) {
    return;
  }

  await db.execute(`
    ALTER TABLE ${TABLE_NAME}
    ADD COLUMN profile_pic_url VARCHAR(500) DEFAULT NULL AFTER password_hash
  `);
};

exports.ensureOtpTable = async () => {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS ${OTP_TABLE_NAME} (
      id INT NOT NULL AUTO_INCREMENT,
      mobile VARCHAR(20) NOT NULL,
      otp VARCHAR(10) NOT NULL,
      expires_at DATETIME NOT NULL,
      attempts INT NOT NULL DEFAULT 1,
      is_verified TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY unique_mobile (mobile)
    )
  `);
};

exports.findAgentByEmail = async (email) => {
  const [rows] = await db.execute(
    `SELECT id, full_name, email, phone_number, password_hash, profile_pic_url, is_active
     FROM ${TABLE_NAME}
     WHERE email = ?
     LIMIT 1`,
    [email]
  );

  return rows[0] || null;
};

exports.findAgentByPhone = async (phoneNumber) => {
  const [rows] = await db.execute(
    `SELECT id, full_name, email, phone_number, password_hash, profile_pic_url, is_active
     FROM ${TABLE_NAME}
     WHERE phone_number = ?
     LIMIT 1`,
    [phoneNumber]
  );

  return rows[0] || null;
};

exports.findAgentByEmailOrPhone = async (identifier) => {
  const [rows] = await db.execute(
    `SELECT *
     FROM ${TABLE_NAME}
     WHERE email = ? OR phone_number = ?
     LIMIT 1`,
    [identifier, identifier]
  );

  return rows[0] || null;
};

exports.createAgent = async ({ fullName, email, phoneNumber, passwordHash }) => {
  const [result] = await db.execute(
    `INSERT INTO ${TABLE_NAME} (full_name, email, phone_number, password_hash)
     VALUES (?, ?, ?, ?)`,
    [fullName, email, phoneNumber, passwordHash]
  );

  const [rows] = await db.execute(
    `SELECT id, full_name, email, phone_number, profile_pic_url, is_active, created_at
     FROM ${TABLE_NAME}
     WHERE id = ?`,
    [result.insertId]
  );

  return rows[0] || null;
};

exports.saveOrUpdateOtp = async ({ mobile, otp, expiresAt }) => {
  const [existingRows] = await db.execute(
    `SELECT id FROM ${OTP_TABLE_NAME} WHERE mobile = ? LIMIT 1`,
    [mobile]
  );

  if (existingRows.length > 0) {
    await db.execute(
      `UPDATE ${OTP_TABLE_NAME}
       SET otp = ?, expires_at = ?, attempts = attempts + 1, is_verified = 0
       WHERE mobile = ?`,
      [otp, expiresAt, mobile]
    );
    return;
  }

  await db.execute(
    `INSERT INTO ${OTP_TABLE_NAME} (mobile, otp, expires_at, attempts, is_verified)
     VALUES (?, ?, ?, 1, 0)`,
    [mobile, otp, expiresAt]
  );
};

exports.verifyOtpRecord = async ({ mobile, otp }) => {
  const [rows] = await db.execute(
    `SELECT * FROM ${OTP_TABLE_NAME}
     WHERE mobile = ? AND otp = ? AND expires_at > NOW()
     LIMIT 1`,
    [mobile, otp]
  );

  return rows[0] || null;
};

exports.markOtpVerified = async (mobile) => {
  await db.execute(
    `UPDATE ${OTP_TABLE_NAME}
     SET is_verified = 1
     WHERE mobile = ?`,
    [mobile]
  );
};

exports.getVerifiedOtp = async (mobile) => {
  const [rows] = await db.execute(
    `SELECT * FROM ${OTP_TABLE_NAME}
     WHERE mobile = ? AND is_verified = 1 AND expires_at > NOW()
     LIMIT 1`,
    [mobile]
  );

  return rows[0] || null;
};

exports.clearOtpVerification = async (mobile) => {
  await db.execute(
    `UPDATE ${OTP_TABLE_NAME}
     SET otp = '', is_verified = 0
     WHERE mobile = ?`,
    [mobile]
  );
};

exports.updateAgentPasswordByPhone = async ({ phoneNumber, passwordHash }) => {
  const [result] = await db.execute(
    `UPDATE ${TABLE_NAME}
     SET password_hash = ?
     WHERE phone_number = ?`,
    [passwordHash, phoneNumber]
  );

  return result.affectedRows;
};
