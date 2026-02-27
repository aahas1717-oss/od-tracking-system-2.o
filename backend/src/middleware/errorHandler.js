/**
 * Error handling middleware
 * Catches unhandled errors and prevents server crashes
 */
const errorHandler = (err, req, res, next) => {
  console.error('[ERROR]', new Date().toISOString(), err.message);
  
  // Don't crash on errors - always return valid response
  try {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'Internal server error';
    
    // Log detailed error for debugging
    if (status >= 500) {
      console.error('[CRITICAL]', err.stack);
    }
    
    res.status(status).json({
      success: false,
      error: message,
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method,
    });
  } catch (wrappedError) {
    console.error('[FATAL] Error handler crashed:', wrappedError);
    res.status(500).json({ 
      error: 'Server error',
      timestamp: new Date().toISOString(),
    });
  }
};

// Catch-all for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

// Catch-all for uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('[UNCAUGHT EXCEPTION]', error);
  // Graceful exit after logging
  process.exit(1);
});

module.exports = {
  errorHandler,
};
