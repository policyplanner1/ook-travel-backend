const policyIssueService = require('../services/policyIssueService');

exports.savePolicyIssue = async (req, res) => {
  try {
    const result = await policyIssueService.savePolicyIssue({
      ...req.body,
      agent_id: req.session?.agent?.id ?? req.body.agent_id ?? null,
      file: Array.isArray(req.files) ? req.files[0] ?? null : null,
    });

    return res.status(201).json({
      ok: true,
      message: result.emailStatus?.sent
        ? 'Policy issue data saved successfully and policy email sent'
        : 'Policy issue data saved successfully',
      data: result.record,
      emailStatus: result.emailStatus,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.saveBulkDocument = async (req, res) => {
  try {
    const uploadedFile = Array.isArray(req.files) ? req.files[0] : null;
    const record = await policyIssueService.saveBulkDocument({
      ...req.body,
      file: uploadedFile,
      agent_id: req.session?.agent?.id ?? req.body.agent_id ?? null,
    });

    return res.status(201).json({
      ok: true,
      message: 'Bulk document saved successfully',
      data: record,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.getAllBulkDocuments = async (_req, res) => {
  try {
    const records = await policyIssueService.getAllBulkDocuments();

    return res.status(200).json({
      ok: true,
      data: records,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.updatePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment } = req.body;

    const record = await policyIssueService.updatePolicyIssuePayment({ id, payment });
    if (!record) {
      return res.status(404).json({
        ok: false,
        error: 'Policy issue record not found',
      });
    }

    return res.status(200).json({
      ok: true,
      message: 'Payment updated successfully',
      data: record,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await policyIssueService.getPolicyIssueById(id);

    if (!record) {
      return res.status(404).json({
        ok: false,
        error: 'Policy issue record not found',
      });
    }

    return res.status(200).json({
      ok: true,
      data: record,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.getByUUID = async (req, res) => {
  try {
    const { uuid } = req.params;
    const records = await policyIssueService.getPolicyIssuesByUUID(uuid);

    return res.status(200).json({
      ok: true,
      data: records,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.getPremiumByAgentId = async (req, res) => {
  try {
    const { agentId } = req.params;
    const premiumDetails = await policyIssueService.getPremiumByAgentId(agentId);

    return res.status(200).json({
      ok: true,
      data: premiumDetails,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.showInvoice = async (req, res) => {
  try {
    const { uuid } = req.params;
    const pdfBuffer = await policyIssueService.getInvoicePdfBufferByUUID(uuid);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="invoice-${uuid}.pdf"`);
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    const statusCode = error.message === 'Policy issue details not found for this uuid' ? 404 : 400;
    return res.status(statusCode).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.getByAgentId = async (req, res) => {
  try {
    const { agentId } = req.params;
    const records = await policyIssueService.getPolicyIssuesByAgentId(agentId);

    return res.status(200).json({
      ok: true,
      data: records,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.getAll = async (_req, res) => {
  try {
    const records = await policyIssueService.getAllPolicyIssues();

    return res.status(200).json({
      ok: true,
      data: records,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
};
