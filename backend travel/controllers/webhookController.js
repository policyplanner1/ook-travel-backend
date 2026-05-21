const crypto = require('crypto');
const { fetchLeadById, normalizeFieldData } = require('../services/facebookService');
const { upsertLead } = require('../services/firestoreService');

const FB_VERIFY_TOKEN = process.env.FB_VERIFY_TOKEN;
const FB_APP_SECRET = process.env.FB_APP_SECRET;

function verifySignature(req) {
  try {
    const signature = req.headers['x-hub-signature-256'];
    if (!signature || !FB_APP_SECRET) return false;

    const expected = 'sha256=' + crypto
      .createHmac('sha256', FB_APP_SECRET)
      .update(req.rawBody)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expected)
    );
  } catch (e) {
    return false;
  }
}

/**
 * GET /webhook
 * Facebook verification handshake.
 */
async function verifyWebhook(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === FB_VERIFY_TOKEN) {
    console.log('[Webhook] Verified.');
    return res.status(200).send(challenge);
  }
  console.warn('[Webhook] Verification failed.');
  return res.sendStatus(403);
}

/**
 * POST /webhook
 * Receive leadgen events, fetch full lead, store in Firestore.
 */
async function receiveWebhook(req, res) {
      console.log('[Webhook] hit', {
    method: req.method,
    url: req.originalUrl,
    sig: req.headers['x-hub-signature-256'] ? 'present' : 'missing',
    rawLen: req.rawBody ? req.rawBody.length : 0
  });
  
  // 1) Signature
//   if (!verifySignature(req)) {
//     console.warn('[Webhook] Invalid signature.');
//     return res.sendStatus(401);
//   }

const SKIP_FB_SIGNATURE = process.env.SKIP_FB_SIGNATURE === '1';
if (!SKIP_FB_SIGNATURE && !verifySignature(req)) {
  console.warn('[Webhook] Invalid signature.');
  return res.sendStatus(401);
}

  const body = req.body;
  console.log('[Webhook] body\n', JSON.stringify(req.body, null, 2));
  
  if (body?.object !== 'page' || !Array.isArray(body?.entry)) {
    return res.sendStatus(400);
  }

  try {
    const tasks = [];

    for (const entry of body.entry) {
      if (!Array.isArray(entry?.changes)) continue;

      for (const change of entry.changes) {
        if (change?.field !== 'leadgen') continue;

        const val = change?.value || {};
        const leadId = val.leadgen_id;
        if (!leadId) continue;

        tasks.push((async () => {
          try {
            const lead = await fetchLeadById(leadId); // ensure fetch asks for: id, ad_id, ad_name, campaign_id, campaign_name, form_id, created_time, field_data
            const fields = normalizeFieldData(lead.field_data || []);

            const toSave = {
              lead_id: lead.id,
              ad_id: lead.ad_id ?? null,
              ad_name: lead.ad_name ?? null,
              campaign_id: lead.campaign_id ?? null,
              campaign_name: lead.campaign_name ?? null,
              form_id: lead.form_id ?? null,
              created_time: lead.created_time ?? null, // ISO from Graph
              page_id: val.page_id || entry.id || null,
              adgroup_id: val.adgroup_id ?? null,
              fields,
              raw_webhook: change,
              raw_graph: lead,
            };

            await upsertLead(leadId, toSave);
            console.log(`[Webhook] Stored lead ${leadId}`);
          } catch (e) {
            console.error(`[Webhook] Failed lead ${leadId}:`, e?.response?.data || e);
          }
        })());
      }
    }

    await Promise.all(tasks);
    return res.sendStatus(200);
  } catch (err) {
    console.error('[Webhook] Error:', err?.response?.data || err);
    return res.sendStatus(500);
  }
}


module.exports = {
  verifyWebhook,
  receiveWebhook
};
