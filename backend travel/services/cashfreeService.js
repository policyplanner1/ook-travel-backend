const axios = require('axios');
const crypto = require('crypto');
const { randomUUID } = require('crypto');
const cashfreeModel = require('../models/cashfreeModel');

const CASHFREE_API_VERSION = '2023-08-01';

const getConfig = () => {
  const clientId = process.env.CASHFREE_CLIENT_ID;
  const clientSecret = process.env.CASHFREE_CLIENT_SECRET;
  const envName = String(process.env.CASHFREE_ENV || 'sandbox').toLowerCase();
  const baseUrl = envName === 'production'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';

  if (!clientId || !clientSecret) {
    throw new Error('Cashfree configuration missing. Please set CASHFREE_CLIENT_ID and CASHFREE_CLIENT_SECRET.');
  }

  return {
    baseUrl,
    clientId,
    clientSecret,
    webhookSecret: process.env.CASHFREE_WEBHOOK_SECRET || clientSecret,
  };
};

const getHeaders = () => {
  const { clientId, clientSecret } = getConfig();

  return {
    'Content-Type': 'application/json',
    'x-api-version': CASHFREE_API_VERSION,
    'x-client-id': clientId,
    'x-client-secret': clientSecret,
    'x-request-id': randomUUID(),
  };
};

const firstNonEmpty = (...values) => values.find((value) => typeof value === 'string' && value.trim());

const normalizeOrderId = (orderId) => {
  if (!orderId) {
    return `order_${Date.now()}`;
  }

  const normalized = String(orderId).trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  if (normalized.length < 3 || normalized.length > 45) {
    throw new Error('order_id must be 3 to 45 characters and contain only letters, numbers, "_" or "-".');
  }

  return normalized;
};

const normalizeAmount = (value) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue < 1) {
    throw new Error('order_amount must be a valid number greater than or equal to 1.');
  }

  return Number(numericValue.toFixed(2));
};

const validateCustomerDetails = (customerDetails = {}) => {
  if (!customerDetails || typeof customerDetails !== 'object') {
    throw new Error('customer_details is required and must be an object.');
  }

  const customerId = firstNonEmpty(customerDetails.customer_id, customerDetails.customerId);
  const customerPhone = firstNonEmpty(customerDetails.customer_phone, customerDetails.customerPhone);

  if (!customerId) {
    throw new Error('customer_details.customer_id is required.');
  }

  if (!customerPhone) {
    throw new Error('customer_details.customer_phone is required.');
  }

  return {
    customer_id: customerId,
    customer_phone: customerPhone,
    ...(firstNonEmpty(customerDetails.customer_email, customerDetails.customerEmail)
      ? { customer_email: firstNonEmpty(customerDetails.customer_email, customerDetails.customerEmail) }
      : {}),
    ...(firstNonEmpty(customerDetails.customer_name, customerDetails.customerName)
      ? { customer_name: firstNonEmpty(customerDetails.customer_name, customerDetails.customerName) }
      : {}),
  };
};

const parseAxiosError = (error) => {
  if (error.response) {
    const message = error.response.data?.message
      || error.response.data?.error?.message
      || error.response.statusText
      || 'Cashfree request failed';

    return {
      statusCode: error.response.status,
      message,
      details: error.response.data,
    };
  }

  return {
    statusCode: 500,
    message: error.message || 'Cashfree request failed',
    details: null,
  };
};

const fetchOrderPayments = async (orderId) => {
  const { baseUrl } = getConfig();
  const response = await axios.get(`${baseUrl}/orders/${encodeURIComponent(orderId)}/payments`, {
    headers: getHeaders(),
  });

  return Array.isArray(response.data) ? response.data : [];
};

const fetchOrder = async (orderId) => {
  const { baseUrl } = getConfig();
  const response = await axios.get(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    headers: getHeaders(),
  });

  return response.data;
};


exports.createOrder = async (payload = {}) => {
  const orderId = normalizeOrderId(payload.order_id || payload.orderId);
  const orderAmount = normalizeAmount(payload.order_amount || payload.orderAmount);
  const orderCurrency =
    firstNonEmpty(payload.order_currency, payload.orderCurrency) || 'INR';

  const customerDetails = validateCustomerDetails(
    payload.customer_details || payload.customerDetails
  );

  const orderMeta = {
    return_url:
      "http://localhost:1200/cashfree/payment-status?orderId={order_id}",
    notify_url:
      "http://localhost:1200/cashfree/webhook", // optional but recommended
    ...(payload.order_meta || {}), // merge user-provided meta
  };

  const requestBody = {
    order_id: orderId,
    order_amount: orderAmount,
    order_currency: orderCurrency,
    customer_details: customerDetails,
    order_meta: orderMeta,
  };

  // Optional fields
  if (payload.order_note) {
    requestBody.order_note = String(payload.order_note);
  }

  if (payload.order_expiry_time) {
    requestBody.order_expiry_time = payload.order_expiry_time;
  }

  if (payload.order_tags && typeof payload.order_tags === 'object') {
    requestBody.order_tags = payload.order_tags;
  }

  try {
    const { baseUrl } = getConfig();

    const response = await axios.post(`${baseUrl}/orders`, requestBody, {
      headers: {
        ...getHeaders(),
        'x-idempotency-key': randomUUID(),
      },
    });

    // ✅ Save order locally
    const savedOrder = await cashfreeModel.createOrUpdateOrder({
      orderId: response.data.order_id || orderId,
      cfOrderId: response.data.cf_order_id,
      paymentSessionId: response.data.payment_session_id,
      referenceId:
        payload.reference_id || payload.referenceId || null,
      orderAmount,
      orderCurrency,
      orderStatus: response.data.order_status || 'ACTIVE',
      customerId: customerDetails.customer_id,
      customerDetails,
      orderMeta: requestBody.order_meta,
      orderTags: requestBody.order_tags || null,
      cashfreeResponse: response.data,
    });

    return {
      order: response.data,
      localOrder: savedOrder,
    };
  } catch (error) {
    throw parseAxiosError(error);
  }
};

exports.verifyWebhookSignature = ({ signature, timestamp, rawBody }) => {
  if (!signature || !timestamp || rawBody === undefined) {
    return false;
  }

  const { webhookSecret } = getConfig();
  const computedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(String(timestamp) + String(rawBody))
    .digest('base64');

  return computedSignature === signature;
};

exports.handleWebhook = async ({ headers, rawBody, body }) => {
  const signature = headers['x-webhook-signature'];
  const timestamp = headers['x-webhook-timestamp'];

  const isValid = exports.verifyWebhookSignature({ signature, timestamp, rawBody });
  if (!isValid) {
    const error = new Error('Invalid Cashfree webhook signature.');
    error.statusCode = 400;
    throw error;
  }

  const eventType = body?.type || null;
  const orderId = body?.data?.order?.order_id || null;
  const orderData = body?.data?.order || {};
  const payment = body?.data?.payment || null;
  const paymentStatus = payment?.payment_status || null;

  if (orderId) {
    await cashfreeModel.createOrUpdateOrder({
      orderId,
      cfOrderId: null,
      paymentSessionId: null,
      referenceId: null,
      orderAmount: normalizeAmount(orderData.order_amount || payment?.payment_amount || 1),
      orderCurrency: orderData.order_currency || payment?.payment_currency || 'INR',
      orderStatus: paymentStatus || eventType,
      customerId: body?.data?.customer_details?.customer_id || null,
      customerDetails: body?.data?.customer_details || null,
      orderMeta: null,
      orderTags: orderData.order_tags || null,
      cashfreeResponse: null,
    });

    await cashfreeModel.updateOrderStatus({
      orderId,
      cfOrderId: null,
      orderStatus: paymentStatus || eventType,
      latestPayment: payment,
      latestWebhookType: eventType,
      latestWebhookPayload: body,
    });
  }

  return {
    received: true,
    valid: true,
    order_id: orderId,
    event_type: eventType,
    payment_status: paymentStatus,
  };
};

exports.getPaymentStatus = async ({ orderId, cfPaymentId }) => {
  if (!orderId) {
    throw new Error('order_id is required.');
  }

  try {
    const [order, payments, localOrder] = await Promise.all([
      fetchOrder(orderId),
      fetchOrderPayments(orderId),
      cashfreeModel.getOrderByOrderId(orderId),
    ]);

    const latestPayment = cfPaymentId
      ? payments.find((payment) => String(payment.cf_payment_id) === String(cfPaymentId)) || null
      : payments[0] || null;

    await cashfreeModel.createOrUpdateOrder({
      orderId: order.order_id || orderId,
      cfOrderId: order.cf_order_id || null,
      paymentSessionId: order.payment_session_id || null,
      referenceId: localOrder?.reference_id || null,
      orderAmount: normalizeAmount(order.order_amount),
      orderCurrency: order.order_currency || 'INR',
      orderStatus: order.order_status || null,
      customerId: order.customer_details?.customer_id || localOrder?.customer_id || null,
      customerDetails: order.customer_details || localOrder?.customer_details || null,
      orderMeta: order.order_meta || localOrder?.order_meta || null,
      orderTags: order.order_tags || localOrder?.order_tags || null,
      cashfreeResponse: order,
    });

    if (latestPayment) {
      await cashfreeModel.updateOrderStatus({
        orderId,
        cfOrderId: latestPayment.cf_payment_id || null,
        orderStatus: latestPayment.payment_status || order.order_status || null,
        latestPayment,
        latestWebhookType: null,
        latestWebhookPayload: null,
      });
    }

    return {
      order,
      payment: latestPayment,
      payments,
      localOrder: await cashfreeModel.getOrderByOrderId(orderId),
    };
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    throw parseAxiosError(error);
  }
};
