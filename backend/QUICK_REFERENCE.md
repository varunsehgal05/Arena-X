# Arena X - Quick Reference Card

## New Utilities at a Glance

### Rate Limiter
```javascript
const rateLimiter = require('./utils/rateLimiter');

// Check if action is limited
const isLimited = await rateLimiter.isLimited(
  'user123', // identifier
  'login',   // action
  5,         // max attempts
  900        // window in seconds
);

if (isLimited) return res.status(429).json({ message: 'Too many attempts' });

// Reset limit
await rateLimiter.reset('user123', 'login');

// Get remaining attempts
const remaining = await rateLimiter.getRemaining('user123', 'login', 5);
```

### OTP Manager
```javascript
const otpManager = require('./utils/otpManager');

// Generate & store OTP
const code = await otpManager.generateAndStore('user@email.com', 'registration_email', 600);

// Verify OTP (auto-deletes on success)
const isValid = await otpManager.verify('user@email.com', userCode, 'registration_email');

// Invalidate OTP
await otpManager.invalidate('user@email.com', 'registration_email');
```

### Input Sanitization
```javascript
// Applied automatically via middleware
// Input: '<script>alert(1)</script>'
// Output: '&lt;script&gt;alert(1)&lt;/script&gt;'

// Or manually:
const { sanitizeInput, sanitizeObject } = require('./utils/sanitizer');
const cleaned = sanitizeInput(userBio);
const cleanedObj = sanitizeObject(req.body);
```

### Error Handling
```javascript
// ❌ Wrong
catch (err) { res.status(500).json({ message: err.message }); }

// ✅ Correct
catch (err) { next(err); }

// Errors are automatically:
// - Masked for sensitive data
// - Tagged with request ID
// - Logged server-side
// - Returned safely to client
```

### Request ID
```javascript
// Available in all requests
console.log(req.id);        // req_1234567890_abc123
console.log(req.requestId); // same thing

// In responses
// X-Request-ID: req_1234567890_abc123
```

### Environment Validation
```javascript
// Automatic at startup - no code needed
// If validation fails, server won't start
// Check .env has all required vars:
NODE_ENV, PORT, JWT_SECRET, MONGO_URI, REDIS_URL, CLIENT_URL
```

### Validation Middleware
```javascript
const { validateRequest, loginSchema } = require('./lib/validators');

router.post('/login', validateRequest(loginSchema), controller.login);

// In controller:
exports.login = async (req, res, next) => {
  const { identifier, password } = req.validated;
  // Your logic...
};
```

---

## Common Tasks

### Add Rate Limiting to New Endpoint
```javascript
const isLimited = await rateLimiter.isLimited(req.ip, 'action_name', 10, 3600);
if (isLimited) return res.status(429).json({ message: 'Too many requests' });
```

### Add OTP Protection
```javascript
// Generate
const otp = await otpManager.generateAndStore(target, 'type', 600);
// Verify
const valid = await otpManager.verify(target, code, 'type');
```

### Add Request Validation
```javascript
// 1. Add schema to lib/validators.js
const newSchema = z.object({ field: z.string() });

// 2. Use in route
router.post('/endpoint', validateRequest(newSchema), controller);
```

### Log with Request ID
```javascript
console.log(`[${req.id}] User action:`, action);
// Output: [req_1234567890_abc123] User action: login
```

### Test Security Feature
```bash
# Rate limiting
for i in {1..10}; do curl -X POST http://localhost:5000/api/auth/login \
  -d '{"identifier":"x","password":"y"}'; done

# XSS sanitization
curl -X POST http://localhost:5000/api/message \
  -d '{"content":"<script>alert(1)</script>"}'

# Request ID
curl -i http://localhost:5000/api/health | grep X-Request-ID
```

---

## Error Codes

| Code | Meaning | Action |
|------|---------|--------|
| 400 | Validation failed | Check error details |
| 401 | Not authenticated | Login required |
| 403 | Not authorized | Insufficient permissions |
| 429 | Rate limited | Wait and retry |
| 500 | Server error | Check logs with request ID |

---

## Key Environment Variables

```bash
JWT_SECRET        # Min 32 chars. Generate: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
REDIS_URL         # redis://localhost:6379 (required for rate limiting & OTP)
MONGO_URI         # mongodb://localhost:27017/arena-x
CLIENT_URL        # http://localhost:3000
NODE_ENV          # development | production | test
PORT              # 5000 (default)
```

---

## File Locations

| Feature | Location |
|---------|----------|
| Rate Limiter | `/utils/rateLimiter.js` |
| OTP Manager | `/utils/otpManager.js` |
| Input Sanitization | `/utils/sanitizer.js` |
| Error Handler | `/utils/errorHandler.js` |
| Validators | `/lib/validators.js` |
| Request ID MW | `/middleware/requestId.js` |
| Env Validator | `/utils/envValidator.js` |
| Auth Controller | `/controllers/authController.js` |
| Server Setup | `/server.js` |

---

## Debugging with Request ID

```bash
# 1. Get request ID from response header
X-Request-ID: req_1720303200000_a1b2c3d4

# 2. Find related logs
grep "req_1720303200000_a1b2c3d4" logs/*.log

# 3. Or in code
console.log(`[${req.id}]`, 'Debug info');
```

---

## Performance Tips

- Always paginate large result sets
- Use `.lean()` for read-only Mongoose queries
- Cache frequently accessed data with Redis
- Add database indexes for commonly filtered fields
- Use aggregation pipeline for complex queries

---

## Security Checklist

- [ ] All endpoints have input validation
- [ ] Sensitive endpoints have rate limiting
- [ ] OTPs are Redis-backed (not in-memory)
- [ ] All errors use centralized handler
- [ ] Request IDs are logged
- [ ] Input sanitization is enabled
- [ ] Security headers are set
- [ ] Env vars are validated at startup

---

## Need Help?

- **Security questions**: See `SECURITY.md`
- **Database optimization**: See `DATABASE_SCHEMA.md`
- **Code examples**: See `IMPLEMENTATION_GUIDE.md`
- **Summary of changes**: See `IMPROVEMENTS.md`
