const express = require('express');
const proposalController = require('../controllers/proposalController');
const router = express.Router();

// Route to create a proposal
router.post('/bajaj', proposalController.processProposal);

module.exports = router;
