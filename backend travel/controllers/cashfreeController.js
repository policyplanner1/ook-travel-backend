const cashfreeService = require('../services/cashfreeService');

const resolveStatusCode = (error, fallback = 400) => error.statusCode || fallback;

exports.createOrder = async (req, res) => {
  try {
    const result = await cashfreeService.createOrder(req.body);

    return res.status(201).json({
      ok: true,
      message: 'Cashfree order created successfully.',
      data: result,
    });
  } catch (error) {
    return res.status(resolveStatusCode(error)).json({
      ok: false,
      error: error.message,
      details: error.details || null,
    });
  }
};

exports.handleWebhook = async (req, res) => {
  try {
    const result = await cashfreeService.handleWebhook({
      headers: req.headers,
      rawBody: req.rawBody,
      body: req.body,
    });

    return res.status(200).json({
      ok: true,
      message: 'Cashfree webhook processed successfully.',
      data: result,
    });
  } catch (error) {
    return res.status(resolveStatusCode(error)).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.getPaymentStatus = async (req, res) => {
  try {
    const orderId = req.query.order_id || req.query.orderId;
    const cfPaymentId = req.query.cf_payment_id || req.query.cfPaymentId;
    const result = await cashfreeService.getPaymentStatus({ orderId, cfPaymentId });

    return res.status(200).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return res.status(resolveStatusCode(error)).json({
      ok: false,
      error: error.message,
      details: error.details || null,
    });
  }
};
