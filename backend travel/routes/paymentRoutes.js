// routes/policyRoutes.js
const express = require('express');
const paymentController = require('../controllers/paymentController');
const router = express.Router();

// Assuming payment gateway sends POST data on return URL
router.post('/bajaj-return', paymentController.handlePaymentReturn);

// If it uses GET, you can also add
router.get('/bajaj-return', paymentController.handlePaymentReturn);

module.exports = router;
