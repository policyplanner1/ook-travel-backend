const express = require('express');
const router = express.Router();
const { verifyWebhook, receiveWebhook } = require('../controllers/webhookController');

// Verification handshake
router.get('/', verifyWebhook);

// Leadgen events
router.post('/', receiveWebhook);

module.exports = router;
