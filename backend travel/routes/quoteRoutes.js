const express = require('express');
const quoteController = require('../controllers/quoteController');
const router = express.Router();

// Route to create a quote
router.post('/create', quoteController.createQuote);

module.exports = router;
