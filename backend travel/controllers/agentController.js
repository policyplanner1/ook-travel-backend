const agentService = require('../services/agentService');
const { sendOnboardingCertificate } = require('../services/mailService');

const formatProfilePictureResponse = (record) => ({
  id: record.id,
  profile_pic_url: record.profile_pic_url,
  created_at: record.created_at,
  updated_at: record.updated_at,
});

exports.saveBankDetails = async (req, res) => {
  try {
    const record = await agentService.saveBankDetails({
      ...req.body,
      agent_id: req.session?.agent?.id ?? req.body.agent_id ?? null,
    });

    let emailStatus = 'skipped';
    if (record?.email) {
      try {
        await sendOnboardingCertificate({
          to: record.email,
          agentName: record.full_name,
          agentId: record.id,
        });
        emailStatus = 'sent';
      } catch {
        emailStatus = 'failed';
      }
    }

    return res.status(200).json({
      ok: true,
      message: 'Bank details saved successfully',
      data: record,
      certificateEmail: emailStatus,
    });
  } catch (error) {
    const statusCode = error.message === 'Agent not found' ? 404 : 400;

    return res.status(statusCode).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.editBankDetails = async (req, res) => {
  try {
    const record = await agentService.editBankDetails({
      ...req.body,
      agent_id: req.session?.agent?.id ?? req.body.agent_id ?? null,
    });

    return res.status(200).json({
      ok: true,
      message: 'Bank details updated successfully',
      data: record,
    });
  } catch (error) {
    const statusCode = error.message === 'Agent not found' ? 404 : 400;

    return res.status(statusCode).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.saveProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        ok: false,
        error: 'profile_pic file is required',
      });
    }

    const fileUrl = `/uploads/profile-pictures/${req.file.filename}`;
    const record = await agentService.saveProfilePicture({
      ...req.body,
      agent_id: req.session?.agent?.id ?? req.body.agent_id ?? null,
      profile_pic_url: fileUrl,
    });

    return res.status(200).json({
      ok: true,
      message: 'Profile picture saved successfully',
      data: formatProfilePictureResponse(record),
    });
  } catch (error) {
    const statusCode = error.message === 'Agent not found' ? 404 : 400;

    return res.status(statusCode).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.editAgentDetails = async (req, res) => {
  try {
    const record = await agentService.editAgentDetails({
      ...req.body,
      agent_id: req.session?.agent?.id ?? req.body.agent_id ?? null,
    });

    return res.status(200).json({
      ok: true,
      message: 'Agent details updated successfully',
      data: record,
    });
  } catch (error) {
    const statusCode = error.message === 'Agent not found' ? 404 : 400;

    return res.status(statusCode).json({
      ok: false,
      error: error.message,
    });
  }
};

exports.editProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        ok: false,
        error: 'profile_pic file is required',
      });
    }

    const fileUrl = `/uploads/profile-pictures/${req.file.filename}`;
    const record = await agentService.editProfilePicture({
      ...req.body,
      agent_id: req.session?.agent?.id ?? req.body.agent_id ?? null,
      profile_pic_url: fileUrl,
    });

    return res.status(200).json({
      ok: true,
      message: 'Profile picture updated successfully',
      data: formatProfilePictureResponse(record),
    });
  } catch (error) {
    const statusCode = error.message === 'Agent not found' ? 404 : 400;

    return res.status(statusCode).json({
      ok: false,
      error: error.message,
    });
  }
};
