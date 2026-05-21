const agentModel = require('../models/agentModel');

const requireNonEmptyString = (value, fieldName) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${fieldName} is required`);
  }

  return value.trim();
};

exports.saveBankDetails = async (payload) => {
  const numericAgentId = Number(payload.agent_id);

  if (!Number.isInteger(numericAgentId) || numericAgentId <= 0) {
    throw new Error('agent_id must be a valid integer');
  }

  const accountHolderName = requireNonEmptyString(payload.account_holder_name, 'account_holder_name');
  const accountNumber = requireNonEmptyString(payload.account_number, 'account_number');
  const bankName = requireNonEmptyString(payload.bank_name, 'bank_name');
  const branchName = requireNonEmptyString(payload.branch_name, 'branch_name');
  const ifscCode = requireNonEmptyString(payload.ifsc_code, 'ifsc_code').toUpperCase();
  const panCardNumber = requireNonEmptyString(payload.pan_card_number, 'pan_card_number').toUpperCase();

  if (!/^\d{6,20}$/.test(accountNumber)) {
    throw new Error('account_number must contain 6 to 20 digits');
  }

  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
    throw new Error('ifsc_code must be a valid IFSC code');
  }

  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panCardNumber)) {
    throw new Error('pan_card_number must be a valid PAN number');
  }

  const affectedRows = await agentModel.saveBankDetails({
    agentId: numericAgentId,
    accountHolderName,
    accountNumber,
    bankName,
    branchName,
    ifscCode,
    panCardNumber,
  });

  if (!affectedRows) {
    throw new Error('Agent not found');
  }

  return agentModel.getAgentBankDetailsById(numericAgentId);
};

exports.editBankDetails = async (payload) => exports.saveBankDetails(payload);

exports.saveProfilePicture = async (payload) => {
  const numericAgentId = Number(payload.agent_id);

  if (!Number.isInteger(numericAgentId) || numericAgentId <= 0) {
    throw new Error('agent_id must be a valid integer');
  }

  if (typeof payload.profile_pic_url !== 'string' || !payload.profile_pic_url.trim()) {
    throw new Error('profile picture is required');
  }

  const affectedRows = await agentModel.saveProfilePicture({
    agentId: numericAgentId,
    profilePicUrl: payload.profile_pic_url.trim(),
  });

  if (!affectedRows) {
    throw new Error('Agent not found');
  }

  return agentModel.getAgentBankDetailsById(numericAgentId);
};

exports.editProfilePicture = async (payload) => exports.saveProfilePicture(payload);

exports.editAgentDetails = async (payload) => {
  const numericAgentId = Number(payload.agent_id);

  if (!Number.isInteger(numericAgentId) || numericAgentId <= 0) {
    throw new Error('agent_id must be a valid integer');
  }

  const fullName = requireNonEmptyString(payload.full_name, 'full_name');
  const email = requireNonEmptyString(payload.email, 'email');
  const phoneNumber = requireNonEmptyString(payload.phone_number, 'phone_number');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('email must be a valid email address');
  }

  if (!/^\d{10}$/.test(phoneNumber)) {
    throw new Error('phone_number must be a 10-digit number');
  }

  const affectedRows = await agentModel.updateAgentDetails({
    agentId: numericAgentId,
    fullName,
    email,
    phoneNumber,
  });

  if (!affectedRows) {
    throw new Error('Agent not found');
  }

  return agentModel.getAgentBankDetailsById(numericAgentId);
};
