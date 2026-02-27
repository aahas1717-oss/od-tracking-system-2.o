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
 * Middleware
 */

// Security middleware
app.use(helmet());

// CORS middleware
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002',
        process.env.CLIENT_URL
      ].filter(Boolean);
      
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`CORS request from disallowed origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    headers: ['Content-Type', 'Authorization'],
  })
);

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

/**
 * Routes
 */

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    message: 'OD Verification System API is running',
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
 * 404 Handler
 */
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
  });
});

/**
 * Error Handling Middleware
 */
app.use(errorHandler);

/**
 * Start Server with retry on EADDRINUSE (tries next ports automatically)
 */
const START_PORT = Number(process.env.PORT) || 5000;
const MAX_RETRIES = 10; // will try START_PORT .. START_PORT + MAX_RETRIES - 1

let server = null;

function printStartupInfo(port) {
  console.log(`\n${'='.repeat(50)}`);
  console.log('OD Verification System - Backend Server');
  console.log(`Server running on port ${port}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`API URL: http://localhost:${port}`);
  console.log(`Client URL: ${process.env.CLIENT_URL || 'http://localhost:3000'}`);
  console.log(`${'='.repeat(50)}\n`);
}

function attemptStart(port, remainingAttempts) {
  // Bind explicitly to IPv4 localhost to avoid IPv6 EADDRINUSE on some Windows setups
  server = app.listen(port, '127.0.0.1');

  server.on('listening', () => {
    printStartupInfo(port);
  });

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} is already in use.`);
      server.removeAllListeners();

      // Check whether an existing server on this port is our healthy server.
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
          // Any 2xx/3xx/4xx/5xx response means something is listening
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => resolve({ ok: true, status: res.statusCode, body }));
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
          console.log(`A server is already running and responding on port ${port}. Exiting.`);
          process.exit(0);
        }

        // Not responding -> try next port (probably a stale bind)
        if (remainingAttempts > 0) {
          const nextPort = port + 1;
          console.log(`Trying port ${nextPort} instead... (${remainingAttempts - 1} attempts left)`);
          setTimeout(() => attemptStart(nextPort, remainingAttempts - 1), 250);
        } else {
          console.error(`All ${MAX_RETRIES} port attempts failed. Please free a port or set PORT env var.`);
          process.exit(1);
        }
      }).catch((e) => {
        console.error('Error checking existing port health:', e);
        process.exit(1);
      });
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
}
  // Run DB migrations (non-blocking if DB not available)
  try {
    const runMigrations = require('../database/init');
    (async () => {
      try {
        await runMigrations();
        // Start server after migrations attempt
        attemptStart(START_PORT, MAX_RETRIES - 1);
      } catch (e) {
        console.warn('Migration step failed or skipped:', e && e.message ? e.message : e);
        attemptStart(START_PORT, MAX_RETRIES - 1);
      }
    })();
  } catch (err) {
    // If migration module cannot be required, continue to start server
    console.warn('Migration module not available, starting server without migrations');
    attemptStart(START_PORT, MAX_RETRIES - 1);
  }

// server start handled above after migrations attempt

/**
 * Graceful Shutdown
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

module.exports = app;