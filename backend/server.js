require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const attendanceRoutes = require('./routes/attendance');
const resultRoutes = require('./routes/results');
const feeRoutes = require('./routes/fees');
const teacherRoutes = require('./routes/teacher');
const studentDashboardRoutes = require('./routes/studentDashboard');
const paymentRoutes = require('./routes/payments');

const { ensureDbConnected } = require('./middleware/db');
require('./cron'); // Start cron jobs
const SKIP_DB_MOCK = process.env.SKIP_DB_MOCK === 'true' || false;
let mockRoutes;
if (SKIP_DB_MOCK) {
  mockRoutes = require('./routes/mock');
}

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGO_URI;
const SKIP_DB = process.env.SKIP_DB === 'true' || false;

if (!MONGODB_URI && !SKIP_DB) {
  console.warn('⚠️  MONGO_URI not found in environment. To start without DB set SKIP_DB=true');
}

app.use(cors());
app.use(express.json());

// Health route - available even if DB not connected
app.get('/', (req, res) => res.send('API is running in ' + (SKIP_DB ? 'Mock Mode' : 'Database Mode')));
app.get('/api/health', (req, res) => res.json({ ok: true }));

// If mock mode requested, mount mock routes early so they bypass DB guard.
if (SKIP_DB_MOCK && mockRoutes) {
  console.log('Starting in SKIP_DB_MOCK mode — mounting mock API routes');
  app.use('/api', mockRoutes);
} else {
  // DB guard for API routes: return 503 quickly if DB is not ready
  app.use((req, res, next) => {
    if (req.path === '/api/health') return next();
    return ensureDbConnected(req, res, next);
  });

  // Mount real routes (route paths must not change)
  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/results', resultRoutes);
  app.use('/api/fees', feeRoutes);
  app.use('/api/dashboard', studentDashboardRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/student', studentDashboardRoutes);
}

// Mongoose 6+ uses new URL parser and unified topology by default — no need to pass them (removes deprecation warnings)
const mongooseOptions = { serverSelectionTimeoutMS: 10000 };

if (MONGODB_URI && !SKIP_DB) {
  console.log('Connecting to MongoDB...');
  mongoose
    .connect(MONGODB_URI, mongooseOptions)
    .then(() => {
      console.log('MongoDB connected');
      // start server only after DB connected
      app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      const msg = err && err.message ? err.message : String(err);
      console.error('MongoDB connection error:', msg);
      if (msg.includes('ECONNREFUSED') && (MONGODB_URI.includes('localhost') || MONGODB_URI.includes('127.0.0.1'))) {
        console.error('Tip: No MongoDB running locally. Set MONGO_URI in .env to your MongoDB Atlas connection string.');
      }
      process.exit(1);
    });
} else {
  // Start server without DB connection (developer mode). Routes that require DB will return 503 via middleware.
  console.warn('Starting server WITHOUT MongoDB connection (SKIP_DB mode).');
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT} (no DB)`);
  });
}

// helpful mongoose connection event logs
mongoose.connection.on('connected', () => console.log('[mongoose] connected'));
mongoose.connection.on('reconnected', () => console.log('[mongoose] reconnected'));
mongoose.connection.on('disconnected', () => console.log('[mongoose] disconnected'));
mongoose.connection.on('error', (err) => console.error('[mongoose] error', err && err.message ? err.message : err));

