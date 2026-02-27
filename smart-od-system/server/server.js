// Main server file
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const odRoutes = require('./routes/odRoutes');
const trackingRoutes = require('./routes/trackingRoutes');
const webauthnRoutes = require('./routes/webauthnRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security middleware
app.use(helmet());
app.use(morgan('dev'));

// CORS configuration
const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
app.use(cors({
  origin: (origin, callback) => {
    // Allow same-origin or any localhost/127.0.0.1 during development for mobile testing
    if (!origin) return callback(null, true);
    if (process.env.NODE_ENV !== 'production') {
      try {
        const o = origin.toLowerCase();
        if (o.includes('localhost') || o.includes('127.0.0.1')) return callback(null, true);
      } catch (e) { /* fallthrough */ }
    }
    if (origin === clientUrl) return callback(null, true);
    console.warn(`[CORS] Blocked origin: ${origin}`);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Rate limiter for APIs
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: 'Too many requests from this IP, please try again later'
});
app.use('/api/', apiLimiter);

// MongoDB Connection with error handling
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/smart_od';
console.log('[MongoDB] Connecting to:', mongoUri.split('@')[1] || mongoUri);

mongoose.connect(mongoUri, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000
})
  .then(() => {
    console.log('[MongoDB] Connected successfully');
  })
  .catch((err) => {
    console.error('[MongoDB] Connection error:', err.message);
    console.error('[MongoDB] Retrying in 5 seconds...');
    setTimeout(() => {
      console.error('[MongoDB] Automatic reconnect not implemented. Please restart the server.');
    }, 5000);
  });

// Handle MongoDB connection events
mongoose.connection.on('disconnected', () => {
  console.warn('[MongoDB] Disconnected from server');
});

mongoose.connection.on('error', (err) => {
  console.error('[MongoDB] Connection error:', err.message);
});

// Routes
app.use('/api', odRoutes);
app.use('/api', trackingRoutes);
app.use('/api/webauthn', webauthnRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Basic root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Smart OD Verification System',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      apply: 'POST /api/apply-od',
      approve: 'POST /api/approve-od',
      track: 'GET /api/track/:token'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found', path: req.path });
});

// Centralized error handling
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`[Server] Running on port ${PORT}`);
  console.log(`[CORS] Allowed origin: ${clientUrl}`);
  console.log(`[Environment] ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('[Server] HTTP server closed');
    mongoose.connection.close(false, () => {
      console.log('[MongoDB] Connection closed');
      process.exit(0);
    });
  });
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received. Shutting down gracefully...');
  mongoose.connection.close(false, () => {
    console.log('[MongoDB] Connection closed');
    process.exit(0);
  });
});
