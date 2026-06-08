const {
  getPaymentResByUUID,
  getPolicyResByUUID,
  updatePolicyResByUUID,
  getProposalReqByUUID,
} = require('../models/policyModel');

const { getBagicToken, fetchPolicyPdfBase64 } = require('../services/policyService');

const safeParse = (v) => { if (!v) return null; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch { return null; } };
const extractPolicyNo = (pr) => pr?.referenceno || pr?.referenceNo || pr?.policyNo || null;
const fullName = (tp) => [tp?.firstname, tp?.middlename, tp?.lastname].filter(Boolean).join(' ').trim();

/**
 * GET /policy/fetch/:uuid
 * 1) read payment_res -> get policyNo, amt
 * 2) read proposal_req -> get name, email, mobile, fromDate, toDate
 * 3) if not cached: get token -> fetch Base64 -> save to policy_res
 * 4) return meta + cached flag
 */
exports.cachePolicyByUUID = async (req, res) => {
  const { uuid } = req.params;
  try {
    // Read both DB payloads
    const [paymentResRaw, proposalReqRaw] = await Promise.all([
      getPaymentResByUUID(uuid),
      getProposalReqByUUID(uuid),
    ]);

    const paymentRes = safeParse(paymentResRaw);
    if (!paymentRes) return res.status(404).json({ ok: false, error: 'payment_res not found' });

    const policyNo = extractPolicyNo(paymentRes);
    if (!policyNo) return res.status(422).json({ ok: false, error: 'policy number not found' });

    const amt = paymentRes?.amt ?? null;

    const proposalReq = safeParse(proposalReqRaw) || {};
    const tp = proposalReq.travelPartnerDtls || {};
    const pd = proposalReq.pTrvPolDtls || {};

    const meta = {
      ok: true,
      cached: false,
      uuid,
      policyNo,
      amt,
      name: fullName(tp),
      email: tp?.email || null,
      mobile: tp?.mobileno || tp?.extCol10 || null,
      fromDate: pd?.fromDate || null,
      toDate: pd?.toDate || null,
    };

    console.log('cachePolicyByUUID meta:', meta);

    // If already cached, return meta (no external call)
    const already = await getPolicyResByUUID(uuid);
    if (already) {
      meta.cached = true;
      return res.json(meta);
    }

    // Fetch from BAGIC and cache
    const token = await getBagicToken();
    const pdfBase64 = await fetchPolicyPdfBase64(policyNo, token); // reads "downloadedpdf"
    await updatePolicyResByUUID(uuid, pdfBase64);

    return res.json(meta); // cached=false
  } catch (err) {
    console.error('cachePolicyByUUID:', err?.response?.data || err.message);
    const status = err?.response?.status || 500;
    res.status(status).json({ ok: false, error: 'Failed to cache policy', details: err.message });
  }
};

// GET /policy/download/:uuid
// Serves PDF from DB cache; if not cached, fetches from external API first then serves
exports.downloadPolicyByUUID = async (req, res) => {
  const { uuid } = req.params;
  try {
    let b64 = await getPolicyResByUUID(uuid);

    if (!b64) {
      // Not cached — read payment_res to get policyNo, then fetch from BAGIC
      const paymentResRaw = await getPaymentResByUUID(uuid);
      const paymentRes = safeParse(paymentResRaw);
      if (!paymentRes) return res.status(404).json({ ok: false, error: 'payment_res not found for this UUID' });

      const policyNo = extractPolicyNo(paymentRes);
      if (!policyNo) return res.status(422).json({ ok: false, error: 'Policy number not found in payment response' });

      const token = await getBagicToken();
      b64 = await fetchPolicyPdfBase64(policyNo, token);
      await updatePolicyResByUUID(uuid, b64);
    }

    // Strip any data URL prefix if present
    b64 = b64.replace(/^data:application\/pdf;base64,/, '');
    const pdfBuf = Buffer.from(b64, 'base64');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="policy.pdf"');
    return res.status(200).send(pdfBuf);
  } catch (err) {
    console.error('downloadPolicyByUUID:', err?.response?.data || err.message);
    const status = err?.response?.status || 500;
    res.status(status).json({ ok: false, error: 'Failed to download policy', details: err.message });
  }
};
