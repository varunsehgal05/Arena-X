/**
 * Sanitize user input to prevent XSS attacks
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') return input;

  // Escape HTML special characters
  const escapeMap = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  };

  return input.replace(/[&<>"'\/]/g, (char) => escapeMap[char]);
}

/**
 * Sanitize object recursively for both XSS and NoSQL injection
 */
function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return typeof obj === 'string' ? sanitizeInput(obj) : obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }

  const sanitized = {};
  for (let [key, value] of Object.entries(obj)) {
    // NoSQL Injection Prevention: Strip operators like $ne, $gt, or dotted keys
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }
    sanitized[key] = sanitizeObject(value);
  }

  return sanitized;
}

/**
 * Middleware to sanitize request body
 */
function sanitizeBodyMiddleware(req, res, next) {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  next();
}

module.exports = {
  sanitizeInput,
  sanitizeObject,
  sanitizeBodyMiddleware,
};
