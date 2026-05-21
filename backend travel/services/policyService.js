const axios = require('axios');
const keys = require('../config/apiKeys');

exports.getBagicToken = async () => {
  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: keys.BAGIC_CLIENT_ID,
    client_secret: keys.BAGIC_CLIENT_SECRET,
    Username: keys.BAGIC_USERNAME, // capital U per spec
    password: keys.BAGIC_PASSWORD,
  });

  const { data } = await axios.post(keys.BAGIC_TOKEN_URL, body, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 15000,
  });

  if (!data?.access_token) throw new Error('Token not received from BAGIC');
  return data.access_token;
};

// ---- NEW: fetch JSON, return Base64 string ----
exports.fetchPolicyPdfBase64 = async (policyNo, token) => {
  const base = (keys.BAGIC_POLICY_BASE || '').replace(/\/+$/, '');
  if (!base) throw new Error('BAGIC_POLICY_BASE not configured');

  const url = `${base}/${encodeURIComponent(policyNo)}`;

  const { data } = await axios.get(url, {
    headers: {
      auth: `Bearer ${token}`,
      // If their gateway actually expects 'auth', keeping both is harmless:
      auth: token,
      Accept: 'application/json',
    },
    timeout: 30000,
  });

  // Optional: ensure vendor says success
  const okCode = (data?.errorCode || '').toString().toUpperCase();
  if (okCode && okCode !== 'PD-00') {
    throw new Error(`Policy API error ${data?.errorCode || ''}: ${data?.errorDescription || 'Unknown error'}`);
  }

  // <-- Exact key provided by you
  let b64 = data?.downloadedPdf;
  if (typeof b64 !== 'string' || b64.length < 100) {
    throw new Error('Base64 PDF not found in response.downloadedPdf');
  }

  // Clean any whitespace/newlines that some APIs include
  b64 = b64.replace(/\s+/g, '').replace(/^data:application\/pdf;base64,/, '');
  return b64;
};