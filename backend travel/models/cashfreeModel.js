const db = require('../config/db');

const TABLE_NAME = 'travel_cashfree_orders';

let tableReadyPromise;

const safeParse = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;

  try {
    return JSON.parse(value);
  } catch (_error) {
    return value;
  }
};

const mapRow = (row) => ({
  ...row,
  customer_details: safeParse(row.customer_details),
  order_meta: safeParse(row.order_meta),
  order_tags: safeParse(row.order_tags),
  cashfree_response: safeParse(row.cashfree_response),
  latest_payment: safeParse(row.latest_payment),
  latest_webhook_payload: safeParse(row.latest_webhook_payload),
});

const ensureTable = async () => {
  if (!tableReadyPromise) {
    tableReadyPromise = db.execute(`
      CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
        id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        order_id VARCHAR(100) NOT NULL,
        cf_order_id VARCHAR(100) NULL,
        payment_session_id VARCHAR(255) NULL,
        reference_id VARCHAR(100) NULL,
        order_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        order_currency VARCHAR(10) NOT NULL DEFAULT 'INR',
        order_status VARCHAR(50) NULL,
        customer_id VARCHAR(100) NULL,
        customer_details LONGTEXT NULL,
        order_meta LONGTEXT NULL,
        order_tags LONGTEXT NULL,
        cashfree_response LONGTEXT NULL,
        latest_payment LONGTEXT NULL,
        latest_webhook_type VARCHAR(100) NULL,
        latest_webhook_payload LONGTEXT NULL,
        webhook_received_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_${TABLE_NAME}_order_id (order_id),
        INDEX idx_${TABLE_NAME}_cf_order_id (cf_order_id),
        INDEX idx_${TABLE_NAME}_reference_id (reference_id)
      )
    `);
  }

  await tableReadyPromise;
};

exports.createOrUpdateOrder = async ({
  orderId,
  cfOrderId,
  paymentSessionId,
  referenceId,
  orderAmount,
  orderCurrency,
  orderStatus,
  customerId,
  customerDetails,
  orderMeta,
  orderTags,
  cashfreeResponse,
}) => {
  await ensureTable();

  await db.execute(
    `INSERT INTO ${TABLE_NAME} (
      order_id,
      cf_order_id,
      payment_session_id,
      reference_id,
      order_amount,
      order_currency,
      order_status,
      customer_id,
      customer_details,
      order_meta,
      order_tags,
      cashfree_response
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      cf_order_id = VALUES(cf_order_id),
      payment_session_id = VALUES(payment_session_id),
      reference_id = VALUES(reference_id),
      order_amount = VALUES(order_amount),
      order_currency = VALUES(order_currency),
      order_status = VALUES(order_status),
      customer_id = VALUES(customer_id),
      customer_details = VALUES(customer_details),
      order_meta = VALUES(order_meta),
      order_tags = VALUES(order_tags),
      cashfree_response = VALUES(cashfree_response)`,
    [
      orderId,
      cfOrderId || null,
      paymentSessionId || null,
      referenceId || null,
      orderAmount,
      orderCurrency || 'INR',
      orderStatus || null,
      customerId || null,
      customerDetails ? JSON.stringify(customerDetails) : null,
      orderMeta ? JSON.stringify(orderMeta) : null,
      orderTags ? JSON.stringify(orderTags) : null,
      cashfreeResponse ? JSON.stringify(cashfreeResponse) : null,
    ]
  );

  return exports.getOrderByOrderId(orderId);
};

exports.updateOrderStatus = async ({
  orderId,
  cfOrderId,
  orderStatus,
  latestPayment,
  latestWebhookType,
  latestWebhookPayload,
}) => {
  await ensureTable();

  const [result] = await db.execute(
    `UPDATE ${TABLE_NAME}
     SET
       cf_order_id = COALESCE(?, cf_order_id),
       order_status = COALESCE(?, order_status),
       latest_payment = COALESCE(?, latest_payment),
       latest_webhook_type = COALESCE(?, latest_webhook_type),
       latest_webhook_payload = COALESCE(?, latest_webhook_payload),
       webhook_received_at = CASE WHEN ? IS NULL THEN webhook_received_at ELSE NOW() END
     WHERE order_id = ?`,
    [
      cfOrderId || null,
      orderStatus || null,
      latestPayment ? JSON.stringify(latestPayment) : null,
      latestWebhookType || null,
      latestWebhookPayload ? JSON.stringify(latestWebhookPayload) : null,
      latestWebhookPayload ? 'received' : null,
      orderId,
    ]
  );

  return result.affectedRows;
};

exports.getOrderByOrderId = async (orderId) => {
  await ensureTable();

  const [rows] = await db.execute(
    `SELECT *
     FROM ${TABLE_NAME}
     WHERE order_id = ?
     LIMIT 1`,
    [orderId]
  );

  return rows.length ? mapRow(rows[0]) : null;
};
