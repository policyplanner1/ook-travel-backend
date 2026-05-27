const router = require('express').Router();
const policyIssueController = require('../controllers/policyIssueController');
const policyIssueUpload = require('../utils/policyIssueUpload');

router.post('/save', policyIssueUpload.any(), policyIssueController.savePolicyIssue);
router.post('/bulk', policyIssueUpload.any(), policyIssueController.saveBulkDocument);
router.get('/bulk/all', policyIssueController.getAllBulkDocuments);
router.patch('/payment/:id', policyIssueController.updatePayment);
router.get('/all', policyIssueController.getAll);
router.get('/invoice/:uuid', policyIssueController.showInvoice);
router.get('/agent/:agentId', policyIssueController.getByAgentId);
// router.get('/id/:id', policyIssueController.getById);
router.get('/premium/agent/:agentId', policyIssueController.getPremiumByAgentId);
router.get('/uuid/:uuid', policyIssueController.getByUUID);

module.exports = router;
