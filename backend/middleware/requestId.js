const crypto = require('crypto');

/**
 * Middleware to add unique request ID for tracing
 */
function requestIdMiddleware(req, res, next) {
  // Check if request ID already exists (from reverse proxy/load balancer)
  const existingId = req.headers['x-request-id'] || req.headers['x-correlation-id'];
  
  const requestId = existingId || `req_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  
  req.id = requestId;
  req.requestId = requestId;

  // Add to response headers
  res.setHeader('X-Request-ID', requestId);

  // Add to logs
  const originalLog = console.log;
  const originalError = console.error;

  const logWithId = (...args) => {
    originalLog(`[${requestId}]`, ...args);
  };

  const errorWithId = (...args) => {
    originalError(`[${requestId}]`, ...args);
  };

  // Store originals and override for this request context
  res.on('finish', () => {
    // Restore original console methods
  });

  next();
}

module.exports = requestIdMiddleware;
