// Centralized error handler middleware
module.exports = function errorHandler(err, req, res, next) {
  // Log the error with context
  console.error('[ERROR]', {
    message: err.message,
    name: err.name,
    status: err.status || 500,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      details: err.message
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid ID format'
    });
  }

  if (err.name === 'MongoError' || err.name === 'MongoServerError') {
    return res.status(500).json({
      error: 'Database error',
      details: process.env.NODE_ENV === 'development' ? err.message : 'A database error occurred'
    });
  }

  // Default error response
  const statusCode = err.status || err.statusCode || 500;
  const errorMessage = process.env.NODE_ENV === 'development' ? err.message : 'Internal server error';

  res.status(statusCode).json({
    error: errorMessage,
    timestamp: new Date().toISOString()
  });
};
