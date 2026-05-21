const express = require('express');
const ckycController = require('../controllers/ckycController');
const router = express.Router();

// Route for processing CKYC data
router.post('/bajaj', ckycController.processCKYC);

module.exports = router;