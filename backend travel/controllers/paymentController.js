// controllers/policyController.js
const paymentModel = require('../models/paymentModel');

exports.handlePaymentReturn = async (req, res) => {
  try {
    // Depending on payment gateway, data could come from req.body (POST) or req.query (GET)
    const paymentData = req.method === 'POST' ? req.body : req.query;

    // Save the payment data to DB
    const uuid = await paymentModel.savePaymentResponse(paymentData);

    // Redirect to Angular frontend URL with uuid in params
    // Example: http://localhost:4200/policy-download/<uuid>
    res.redirect(`https://policyplanner.com/#/policy-download/${uuid}`);
  } catch (error) {
    console.error('Error handling payment return:', error);
    res.status(500).send('Error processing payment return.');
  }
};
