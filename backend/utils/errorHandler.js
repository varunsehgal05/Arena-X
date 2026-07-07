const crypto = require('crypto');

class AppError extends Error {
  constructor(message, statusCode, requestId = '') {
    super(message);
    this.statusCode = statusCode;
    this.requestId = requestId;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Mask sensitive data from error messages
 */
function maskSensitiveData(error) {
  let message = error.message || '';

  // Mask email addresses
  message = message.replace(/[\w\.-]+@[\w\.-]+\.\w+/g, '[EMAIL]');

  // Mask phone numbers
  message = message.replace(/\+?[\d\s\-\(\)]{7,15}/g, '[PHONE]');

  // Mask passwords
  message = message.replace(/password[:\s='"]+[^\s'"]+/gi, 'password: [REDACTED]');

  // Mask tokens
  message = message.replace(/bearer\s+[^\s]+/gi, 'bearer [TOKEN]');

  // Mask MongoDB/SQL queries
  message = message.replace(/\$\w+/g, '[PARAM]');

  return message;
}

/**
 * Create safe error response for client
 */
function createErrorResponse(error, isDev = false) {
  const response = {
    success: false,
    message: isDev ? error.message : maskSensitiveData(error),
    statusCode: error.statusCode || 500,
  };

  // In development, include stack trace
  if (isDev && error.stack) {
    response.stack = error.stack;
  }

  return response;
}

/**
 * Log error with structured format
 */
function logError(error, req = null, requestId = '') {
  const timestamp = new Date().toISOString();
  const method = req?.method || 'UNKNOWN';
  const url = req?.originalUrl || 'UNKNOWN';
  const userAgent = req?.headers['user-agent'] || 'UNKNOWN';

  console.error(`
❌ [${timestamp}] Error (ID: ${requestId})
   Method: ${method} ${url}
   Status: ${error.statusCode || 500}
   Message: ${error.message}
   User-Agent: ${userAgent}
   Stack: ${error.stack}
  `);
}

module.exports = {
  AppError,
  maskSensitiveData,
  createErrorResponse,
  logError,
};
