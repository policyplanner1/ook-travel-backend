// 1) Load env
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

// Your routes
// const quoteRoutes = require('./routes/quoteRoutes');
const ckycRoutes = require('./routes/ckycRoutes');
const proposalRoutes = require('./routes/proposalRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const policyRoutes = require('./routes/policyRoutes');
const policyIssueRoutes = require('./routes/policyIssueRoutes');
const cashfreeRoutes = require('./routes/cashfreeRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const authRoutes = require('./routes/authRoutes');
const bajajRoutes = require('./routes/bajajRoutes');
const agentRoutes = require('./routes/agentRoutes');

const app = express();

// If behind a proxy / SSL termination
app.set('trust proxy', 1);

const allowedOrigins = [
  'http://localhost:4200',
  'http://127.0.0.1:4200',
  'https://policyplanner.com',
  'https://www.policyplanner.com',
  'https://mps-satai.in',
  'http://localhost:3000'
];

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools like Postman/curl that may not send Origin.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// --- RAW BODY CAPTURE for Facebook signature (MUST be before any global parsers) ---
// Public URL is: https://policyplanner.com/travel-insurance/webhook
// Apache/.htaccess strips "/travel-insurance", so Express sees "/webhook"
app.use(
  '/webhook',
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf; // used by verifySignature()
    },
  })
);

// PROBE: log anything that hits "webhook" regardless of env
app.use((req, res, next) => {
  if (req.originalUrl.toLowerCase().includes('webhook')) {
    console.log('[Probe]', {
      method: req.method,
      originalUrl: req.originalUrl,
      path: req.path,
      contentType: req.headers['content-type'],
      sig: req.headers['x-hub-signature-256'] ? 'present' : 'missing',
      rawLen: req.rawBody ? req.rawBody.length : 0,
    });
  }
  next();
});

// --- Mount the webhook handler (must be on /webhook) ---
app.use('/webhook', webhookRoutes);
app.use('/cashfree', cashfreeRoutes);

// --- General parsers for the rest of the app (AFTER webhook to avoid double-parse) ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Session (optional; kept off the webhook path)
app.use(
  session({
    secret: 'insurance-secret',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }, // set true if HTTPS + trust proxy
  })
);

// Health check
app.get('/health', (_req, res) => res.status(200).json({ ok: true }));

// Swagger API docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Travel Insurance API Docs',
}));

// Views (optional)
app.set('view engine', 'ejs');
app.set('views', './views');

// Other routes
// app.use('/quote', quoteRoutes);
app.use('/ckyc', ckycRoutes);
app.use('/proposal', proposalRoutes);
app.use('/payment', paymentRoutes);
app.use('/policy', policyRoutes);
app.use('/policy-issue', policyIssueRoutes);
app.use('/auth', authRoutes);
app.use('/bajaj', bajajRoutes);
app.use('/agent', agentRoutes);

// 404
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// Start server
const PORT = process.env.PORT || 1200;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
