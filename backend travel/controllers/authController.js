const axios = require('axios');
const authModel = require('../models/authModel');
const { hashPassword, verifyPassword } = require('../utils/authUtil');
const { sendWelcomeEmail } = require('../utils/mailer');

const normalizeEmail = (email = '') => email.trim().toLowerCase();
const normalizePhone = (phoneNumber = '') => String(phoneNumber).replace(/\D/g, '');

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidPhone = (phoneNumber) => /^\d{10,15}$/.test(phoneNumber);
const buildOtpSmsUrl = (mobile, otp) =>
  `http://bhashsms.com/api/sendmsg.php?user=polcyp&pass=123456&sender=POLCYP&phone=${encodeURIComponent(
    mobile
  )}&text=Your+OTP+is+${otp}+and+is+valid+for+15+minutes.+Please+use+this+OTP+to+verify+your+account.+-+Team+Policyplanner+-+Policy+Planner&priority=ndnd&stype=normal`;

const sanitizeAgent = (agent) => ({
  id: agent.id,
  fullName: agent.full_name,
  email: agent.email,
  phoneNumber: agent.phone_number,
  profilePicUrl: agent.profile_pic_url || null,
  isActive: Boolean(agent.is_active),
});

const buildAgentLoginResponse = (agent) => {
  const { password_hash, ...agentData } = agent;
  return agentData;
};

exports.signup = async (req, res) => {
  try {
    await authModel.ensureAuthTable();

    const {
      fullName = '',
      fullname = '',
      email = '',
      phoneNumber = '',
      phone = '',
      password = '',
      confirmPassword = '',
    } = req.body;

    const finalFullName = (fullName || fullname).trim();
    const finalEmail = normalizeEmail(email);
    const finalPhoneNumber = normalizePhone(phoneNumber || phone);

    if (!finalFullName || !finalEmail || !finalPhoneNumber || !password || !confirmPassword) {
      return res.status(400).json({
        ok: false,
        message: 'fullname, email, phone number, password and confirm password are required',
      });
    }

    if (!isValidEmail(finalEmail)) {
      return res.status(400).json({ ok: false, message: 'Please enter a valid email address' });
    }

    if (!isValidPhone(finalPhoneNumber)) {
      return res.status(400).json({ ok: false, message: 'Phone number must be 10 to 15 digits' });
    }

    if (password.length < 6) {
      return res.status(400).json({ ok: false, message: 'Password must be at least 6 characters long' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ ok: false, message: 'Password and confirm password do not match' });
    }

    const existingByEmail = await authModel.findAgentByEmail(finalEmail);
    if (existingByEmail) {
      return res.status(409).json({ ok: false, message: 'Email is already registered' });
    }

    const existingByPhone = await authModel.findAgentByPhone(finalPhoneNumber);
    if (existingByPhone) {
      return res.status(409).json({ ok: false, message: 'Phone number is already registered' });
    }

    const agent = await authModel.createAgent({
      fullName: finalFullName,
      email: finalEmail,
      phoneNumber: finalPhoneNumber,
      passwordHash: hashPassword(password),
    });

    req.session.agent = sanitizeAgent(agent);

    sendWelcomeEmail(finalEmail, finalFullName).catch((err) =>
      console.error('Welcome email failed:', err.message)
    );

    return res.status(201).json({
      ok: true,
      message: 'Signup successful',
      agent: sanitizeAgent(agent),
    });
  } catch (error) {
    console.error('Signup error:', error.message);
    return res.status(500).json({ ok: false, message: 'Failed to create account' });
  }
};

exports.login = async (req, res) => {
  try {
    await authModel.ensureAuthTable();
    const { email = '', phoneNumber = '', phone = '', identifier = '', password = '' } = req.body;

    const finalIdentifier = normalizeEmail(identifier || email) || normalizePhone(phoneNumber || phone);

    if (!finalIdentifier || !password) {
      return res.status(400).json({
        ok: false,
        message: 'email or phone number and password are required',
      });
    }

    const lookupValue = finalIdentifier.includes('@')
      ? normalizeEmail(finalIdentifier)
      : normalizePhone(finalIdentifier);

    const agent = await authModel.findAgentByEmailOrPhone(lookupValue);

    if (!agent) {
      return res.status(401).json({ ok: false, message: 'Invalid login credentials' });
    }

    if (!agent.is_active) {
      return res.status(403).json({ ok: false, message: 'Account is inactive' });
    }

    const isPasswordValid = verifyPassword(password, agent.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ ok: false, message: 'Invalid login credentials' });
    }

    req.session.agent = sanitizeAgent(agent);

    return res.status(200).json({
      ok: true,
      message: 'Login successful',
      agent: buildAgentLoginResponse(agent),
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({ ok: false, message: 'Failed to login' });
  }
};

exports.logout = async (req, res) => {
  req.session.destroy(() => {
    res.status(200).json({ ok: true, message: 'Logout successful' });
  });
};

exports.forgotPassword = async (req, res) => {
  try {
    await authModel.ensureAuthTable();
    await authModel.ensureOtpTable();

    const { mobile = '', phoneNumber = '', phone = '' } = req.body;
    const finalMobile = normalizePhone(mobile || phoneNumber || phone);

    if (!finalMobile) {
      return res.status(400).json({ success: false, message: 'Mobile number required' });
    }

    if (!isValidPhone(finalMobile)) {
      return res.status(400).json({ success: false, message: 'Phone number must be 10 to 15 digits' });
    }

    const agent = await authModel.findAgentByPhone(finalMobile);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Mobile number is not registered' });
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await authModel.saveOrUpdateOtp({
      mobile: finalMobile,
      otp,
      expiresAt,
    });

    const response = await axios.get(buildOtpSmsUrl(finalMobile, otp));

    if (/^S\.\d+/.test(response.data)) {
      return res.json({ success: true, message: 'OTP sent successfully' });
    }

    return res.status(502).json({
      success: false,
      message: 'SMS sending failed',
      api: response.data,
    });
  } catch (error) {
    console.log('Forgot password OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
};

exports.verifyResetOtp = async (req, res) => {
  try {
    await authModel.ensureOtpTable();

    const { mobile = '', phoneNumber = '', phone = '', otp = '' } = req.body;
    const finalMobile = normalizePhone(mobile || phoneNumber || phone);
    const finalOtp = String(otp).trim();

    if (!finalMobile || !finalOtp) {
      return res.status(400).json({ success: false, message: 'Mobile & OTP required' });
    }

    const otpRecord = await authModel.verifyOtpRecord({
      mobile: finalMobile,
      otp: finalOtp,
    });

    if (!otpRecord) {
      return res.json({ valid: false });
    }

    await authModel.markOtpVerified(finalMobile);

    return res.json({ valid: true, message: 'OTP verified successfully' });
  } catch (error) {
    console.log('Verify OTP error:', error);
    return res.status(500).json({ valid: false });
  }
};

exports.sendOtp = async (req, res) => {
  try {
    await authModel.ensureOtpTable();

    const { mobile = '', phoneNumber = '', phone = '' } = req.body;
    const finalMobile = normalizePhone(mobile || phoneNumber || phone);

    if (!finalMobile) {
      return res.status(400).json({ success: false, message: 'Mobile number is required' });
    }

    if (!isValidPhone(finalMobile)) {
      return res.status(400).json({ success: false, message: 'Phone number must be 10 to 15 digits' });
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await authModel.saveOrUpdateOtp({ mobile: finalMobile, otp, expiresAt });

    const response = await axios.get(buildOtpSmsUrl(finalMobile, otp));

    if (/^S\.\d+/.test(response.data)) {
      return res.json({ success: true, message: 'OTP sent successfully' });
    }

    return res.status(502).json({ success: false, message: 'SMS sending failed', api: response.data });
  } catch (error) {
    console.error('Send OTP error:', error.message);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    await authModel.ensureOtpTable();

    const { mobile = '', phoneNumber = '', phone = '', otp = '' } = req.body;
    const finalMobile = normalizePhone(mobile || phoneNumber || phone);
    const finalOtp = String(otp).trim();

    if (!finalMobile || !finalOtp) {
      return res.status(400).json({ success: false, message: 'Mobile number and OTP are required' });
    }

    const otpRecord = await authModel.verifyOtpRecord({ mobile: finalMobile, otp: finalOtp });

    if (!otpRecord) {
      return res.status(400).json({ success: false, valid: false, message: 'Invalid or expired OTP' });
    }

    await authModel.markOtpVerified(finalMobile);

    return res.json({ success: true, valid: true, message: 'OTP verified successfully' });
  } catch (error) {
    console.error('Verify OTP error:', error.message);
    return res.status(500).json({ success: false, valid: false, message: 'Internal server error' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    await authModel.ensureAuthTable();
    await authModel.ensureOtpTable();

    const {
      mobile = '',
      phoneNumber = '',
      phone = '',
      password = '',
      newPassword = '',
      confirmPassword = '',
    } = req.body;

    const finalMobile = normalizePhone(mobile || phoneNumber || phone);
    const nextPassword = newPassword || password;

    if (!finalMobile || !nextPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number, password and confirm password are required',
      });
    }

    if (!isValidPhone(finalMobile)) {
      return res.status(400).json({ success: false, message: 'Phone number must be 10 to 15 digits' });
    }

    if (nextPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }

    if (nextPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password and confirm password do not match' });
    }

    const agent = await authModel.findAgentByPhone(finalMobile);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Mobile number is not registered' });
    }

    const verifiedOtp = await authModel.getVerifiedOtp(finalMobile);
    if (!verifiedOtp) {
      return res.status(401).json({
        success: false,
        message: 'Please verify OTP before resetting password',
      });
    }

    await authModel.updateAgentPasswordByPhone({
      phoneNumber: finalMobile,
      passwordHash: hashPassword(nextPassword),
    });

    await authModel.clearOtpVerification(finalMobile);

    return res.status(200).json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    console.log('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset password',
    });
  }
};
