const { Pool } = require('pg');
require('dotenv').config();

let pool = null;
let dbConnected = false;

try {
  // Create a connection pool for PostgreSQL
  pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'od_verification_system',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });

  // Test the connection
  pool.on('connect', () => {
    console.log('✓ Database connection established');
    dbConnected = true;
  });

  pool.on('error', (err) => {
    console.warn('⚠️  Database error:', err.message);
    dbConnected = false;
  });

  // Try connecting immediately
  pool.query('SELECT NOW()', (err, res) => {
    if (err) {
      console.warn('⚠️  Database not available on startup:', err.message);
      console.log('💡 Running in offline mode - database features will be limited');
      dbConnected = false;
    } else {
      console.log('✓ Database connection verified');
      dbConnected = true;
    }
  });
} catch (error) {
  console.warn('⚠️  Failed to initialize database pool:', error.message);
  console.log('💡 Running in offline mode - database features will be limited');
  dbConnected = false;
  
  // Create a dummy pool that returns errors gracefully
  pool = {
    query: async (text, params, callback) => {
      if (callback) {
        callback(new Error('Database not available'), null);
      } else {
        return Promise.reject(new Error('Database not available'));
      }
    },
    end: async () => {},
  };
}

module.exports = pool;
