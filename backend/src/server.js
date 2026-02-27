require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { errorHandler } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/authRoutes');
const dutyRoutes = require('./routes/dutyRoutes');
const locationRoutes = require('./routes/locationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const trackingRoutes = require('./routes/trackingRoutes');

// Initialize Express app
const app = express();

/**
 * SECURITY MIDDLEWARE
 */

// Helmet - set CSP to be more permissive for development
app.use(helmet({
  contentSecurityPolicy: false, // Allow flexibility for development
  frameguard: { action: 'deny' },
}));

console.log('[SERVER] Security middleware (helmet) configured');

/**
 * CORS MIDDLEWARE
 */
app.use(
  cors({
    origin: (origin, callback) => {
      if (process.env.NODE_ENV !== 'production') {
        // In development allow requests from any origin (useful for mobile testing on LAN)
        console.log(`[CORS] Development mode - allowing origin: ${origin || 'no-origin'}`);
        return callback(null, true);
      }

      // Production: allow only configured origins
      const allowedOrigins = [
        process.env.CLIENT_URL,
        'https://your-production-client.example.com',
      ].filter(Boolean);

      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      console.warn(`[CORS] Blocked request from: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    headers: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 200,
  })
);

console.log('[SERVER] CORS configured');

/**
 * BODY PARSER MIDDLEWARE
 */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

console.log('[SERVER] Body parser middleware configured');

/**
 * REQUEST LOGGING MIDDLEWARE
 */
app.use((req, res, next) => {
  const log = `[${new Date().toISOString()}] ${req.method} ${req.path}`;
  if (req.body && Object.keys(req.body).length > 0) {
    console.log(log, '|', JSON.stringify(req.body).substring(0, 100));
  } else {
    console.log(log);
  }
  next();
});

/**
 * RESPONSE TIMEOUT MIDDLEWARE
 */
app.use((req, res, next) => {
  // Set a 30-second timeout for all responses
  res.setTimeout(30000, () => {
    console.warn(`[TIMEOUT] Request to ${req.path} timed out`);
    res.status(408).json({ error: 'Request timeout' });
  });
  next();
});

/**
 * ROUTES
 */

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    message: 'OD Verification System API is running',
    uptime: Math.floor(process.uptime()),
  });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Duty management routes
app.use('/api/duties', dutyRoutes);

// Location tracking routes
app.use('/api/locations', locationRoutes);

// Dashboard/Admin routes
app.use('/api/dashboard', dashboardRoutes);

// Public tracking routes (create link, post location)
// Use '/api/tracking' to match frontend expectations
app.use('/api/tracking', trackingRoutes);

/**
 * 404 HANDLER
 */
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
    available_routes: [
      'POST /api/auth/login',
      'POST /api/auth/register',
      'GET /api/health',
      'POST /api/tracking/create',
      'POST /api/tracking/location',
      'GET /api/tracking/view/:token',
    ],
  });
});

/**
 * ERROR HANDLING MIDDLEWARE
 */
app.use(errorHandler);

/**
 * START SERVER WITH RETRY ON EADDRINUSE
 */
const START_PORT = Number(process.env.PORT) || 5000;
const MAX_RETRIES = 10;

let server = null;

function printStartupInfo(port) {
  console.log(`\n${'='.repeat(60)}`);
  console.log('🚀 OD Verification System - Backend Server');
  console.log(`${' '.repeat(60)}`);
  console.log(`✅ Server running on port ${port}`);
  console.log(`📍 API URL: http://localhost:${port}`);
  console.log(`🌐 Client URL: ${process.env.CLIENT_URL || 'http://localhost:3000'}`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📅 Started at: ${new Date().toISOString()}`);
  console.log(`${'='.repeat(60)}\n`);
}

function attemptStart(port, remainingAttempts) {
  server = app.listen(port, '127.0.0.1', () => {
    printStartupInfo(port);
  });

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.warn(`\n⚠️  Port ${port} is already in use.`);
      server.removeAllListeners();

      // Check if the existing server is healthy
      const http = require('http');
      const checkHealth = (p) => new Promise((resolve) => {
        const options = {
          hostname: '127.0.0.1',
          port: p,
          path: '/api/health',
          method: 'GET',
          timeout: 1500,
        };
        const req = http.request(options, (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => resolve({ ok: true, status: res.statusCode }));
        });
        req.on('error', () => resolve({ ok: false }));
        req.on('timeout', () => {
          req.destroy();
          resolve({ ok: false });
        });
        req.end();
      });

      checkHealth(port).then((result) => {
        if (result.ok) {
          console.log(`✅ A healthy server is already running on port ${port}. Exiting gracefully.`);
          process.exit(0);
        }

        // Try next port
        if (remainingAttempts > 0) {
          const nextPort = port + 1;
          console.log(`trying port ${nextPort}... (${remainingAttempts - 1} attempts left)`);
          setTimeout(() => attemptStart(nextPort, remainingAttempts - 1), 250);
        } else {
          console.error(`❌ Could not find an available port after ${MAX_RETRIES} attempts.`);
          process.exit(1);
        }
      }).catch((e) => {
        console.error('Error checking port health:', e.message);
        process.exit(1);
      });
    } else {
      console.error('❌ Server error:', err.message);
      process.exit(1);
    }
  });
}

/**
 * DATABASE INITIALIZATION
 */
try {
  const runMigrations = require('../database/init');
  (async () => {
    try {
      await runMigrations();
      console.log('[DB] Migrations completed');
      attemptStart(START_PORT, MAX_RETRIES - 1);
    } catch (e) {
      console.warn('[DB] Migration warning:', e && e.message ? e.message : e);
      console.log('[DB] Continuing without migrations...');
      attemptStart(START_PORT, MAX_RETRIES - 1);
    }
  })();
} catch (err) {
  console.warn('[DB] Migration module not available, starting server anyway');
  attemptStart(START_PORT, MAX_RETRIES - 1);
}

/**
 * GRACEFUL SHUTDOWN
 */
process.on('SIGINT', () => {
  console.log('\n[SERVER] Received SIGINT, shutting down gracefully...');
  if (server) {
    server.close(() => {
      console.log('[SERVER] Server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

module.exports = app;