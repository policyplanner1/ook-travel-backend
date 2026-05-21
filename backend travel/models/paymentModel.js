// models/policyModel.js
const db = require('../config/db');

exports.savePaymentResponse = async (paymentData) => {
  const jsonData = JSON.stringify(paymentData);

  // Extract uuid from paymentData
  const { uuid } = paymentData;

  if (!uuid) {
    throw new Error("UUID is required in paymentData");
  }

  // Update the record where uuid matches
  const [result] = await db.execute(
    `UPDATE travel_req_res 
     SET payment_res = ? 
     WHERE uuid = ?`,
    [jsonData, uuid]
  );

  return uuid; // Return the uuid (so controller can redirect Angular with it)
};
