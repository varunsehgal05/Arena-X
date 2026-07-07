# Arena X - Security Implementation Guide

## Overview
This document outlines the security features implemented in the Arena X backend.

## Security Features

### 1. Rate Limiting
- **Location**: `/utils/rateLimiter.js`
- **Purpose**: Prevent brute force attacks on sensitive endpoints
- **Configuration**:
  - 5 login attempts per 15 minutes
  - 5 registration attempts per 15 minutes per IP
  - 3 OTP requests per 15 minutes per email/phone
  
- **Usage**:
  ```javascript
  const isLimited = await rateLimiter.isLimited(identifier, 'login', 5, 900);
  if (isLimited) {
    return res.status(429).json({ message: 'Too many attempts' });
  }
  ```

### 2. OTP Management
- **Location**: `/utils/otpManager.js`
- **Persistence**: Redis (with in-memory fallback)
- **Features**:
  - Auto-expiring OTPs (TTL-based)
  - Secure generation using crypto.randomInt()
  - Automatic cleanup after verification
  - Support for multiple OTP types (registration, profile, password reset)

### 3. Input Sanitization
- **Location**: `/utils/sanitizer.js`
- **Middleware**: Applied globally via `sanitizeBodyMiddleware`
- **Protection**: 
  - HTML entity encoding
  - XSS attack prevention
  - Recursive sanitization of objects/arrays

### 4. Error Handling
- **Location**: `/utils/errorHandler.js`
- **Features**:
  - Sensitive data masking (emails, phones, passwords, tokens)
  - Request ID correlation
  - Structured logging
  - Safe error responses

### 5. Security Headers
- **Helmet.js Configuration**:
  - Content Security Policy (CSP)
  - HSTS (HTTP Strict Transport Security)
  - Referrer Policy
  - Frame Options (X-Frame-Options: DENY)
  - No Sniff

### 6. Request ID Tracing
- **Location**: `/middleware/requestId.js`
- **Purpose**: Trace requests across logs for debugging
- **Header**: `X-Request-ID`

### 7. Environment Validation
- **Location**: `/utils/envValidator.js`
- **Timing**: Validated at server startup
- **Enforcement**: Fails fast if required env vars missing

### 8. Graceful Shutdown
- **Handles**: SIGTERM and SIGINT signals
- **Cleanup**: Closes DB connections and server cleanly
- **Prevention**: Data corruption during deployments

## Recommended Practices

### API Development
1. Always validate request body using `validateRequest(schema)`
2. Use rate limiting for sensitive endpoints
3. Handle errors with `next(err)` not `res.status(500).json()`
4. Never expose internal error messages to clients

### Database Security
1. Always filter queries by `userId` for user data
2. Use parameterized queries (Mongoose/Prisma do this automatically)
3. Never log sensitive queries or results

### Authentication
1. JWT tokens should include minimal info (id only recommended)
2. All auth endpoints are rate-limited
3. Account lockout after 3 failed login attempts
4. 2FA should be optional but encouraged

### Deployment
1. Set `NODE_ENV=production` in production
2. Use strong JWT_SECRET (minimum 32 characters)
3. Configure REDIS_URL for distributed deployments
4. Monitor error logs for security anomalies

## Testing Security

```bash
# Test rate limiting
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identifier":"test","password":"wrong"}' \
  # Repeat 6+ times

# Test input sanitization
curl -X POST http://localhost:5000/api/messages/send \
  -H "Content-Type: application/json" \
  -d '{"content":"<script>alert(1)</script>"}'

# Check request ID in response headers
curl -I http://localhost:5000/api/health
```

## Known Limitations

1. **In-Memory Fallback**: If Redis is unavailable, rate limiting and OTP storage fall back to in-memory, which doesn't work across multiple server instances
2. **MongoDB-PostgreSQL Sync**: Currently still syncing between both databases - migration to PostgreSQL-only recommended
3. **No CSRF Protection**: If frontend is on different domain, add CSRF middleware

## Future Improvements

1. Implement CSRF tokens
2. Add WAF (Web Application Firewall) rules
3. Implement API key rotation
4. Add rate limiting by user role
5. Implement audit logging for sensitive operations
6. Add IP whitelist/blacklist functionality
7. Implement distributed session management
