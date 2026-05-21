const express = require('express');
const router = express.Router();

const bajajBBController = require('../controllers/bajajBBController');

router.post('/bharat-bhraman', bajajBBController.getPremium);

module.exports = router;
