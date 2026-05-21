const { db, admin } = require('../config/firebase');

/**
 * Idempotently upsert a lead into Firestore.
 * Uses the Facebook lead id as the document id.
 */
async function upsertLead(leadId, payload) {
  const ref = db.collection('leads').doc(String(leadId));
  await ref.set(
    {
      ...payload,
      processed_at: admin.firestore.FieldValue.serverTimestamp()
    },
    { merge: true }
  );
}

module.exports = { upsertLead };
