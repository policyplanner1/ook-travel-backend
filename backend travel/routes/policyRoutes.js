const router = require('express').Router();
const { cachePolicyByUUID, downloadPolicyByUUID } = require('../controllers/policyController');

// 1) First hit: fetch token + PDF, save into DB
router.get('/fetch/:uuid', cachePolicyByUUID);

// 2) Download from DB only
router.get('/download/:uuid', downloadPolicyByUUID);

module.exports = router;
