const express = require('express');
const cashfreeController = require('../controllers/cashfreeController');

const router = express.Router();

router.post(
  '/webhook/cashfree',
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  }),
  cashfreeController.handleWebhook
);

router.use(express.json());
router.use(express.urlencoded({ extended: true }));

router.post('/create-order', cashfreeController.createOrder);
router.get('/payment-status', cashfreeController.getPaymentStatus);

module.exports = router;
