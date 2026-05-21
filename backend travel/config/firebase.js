const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

let creds;

// EITHER: inline JSON in env
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  creds = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  // fix escaped newlines in private key
  if (creds.private_key && creds.private_key.includes('\\n')) {
    creds.private_key = creds.private_key.replace(/\\n/g, '\n');
  }
// OR: path to a JSON file
} else if (process.env.FIREBASE_SERVICE_ACCOUNT_FILE) {
  const p = path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_FILE);
  creds = JSON.parse(fs.readFileSync(p, 'utf8'));
} else {
  throw new Error('Firebase credentials not provided. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_FILE');
}

if (!creds.project_id || !creds.client_email || !creds.private_key) {
  throw new Error('Invalid service account JSON: missing project_id/client_email/private_key');
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(creds),
    projectId: creds.project_id, // explicit
  });
  console.log('[Firebase] initialized for project:', creds.project_id, 'as', creds.client_email);
}

const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });

module.exports = { admin, db };
