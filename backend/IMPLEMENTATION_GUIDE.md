# Arena X Backend - Implementation Guide

## Quick Start: Using the New Security Features

### 1. Server Startup

The new security features are **automatically enabled** when the server starts:

```javascript
// This happens automatically in server.js
const { validateEnv } = require('./utils/envValidator');
validateEnv(); // ✅ Validates all env vars

app.use(requestIdMiddleware); // ✅ Adds X-Request-ID
app.use(helmet({ /* strict settings */ })); // ✅ Security headers
app.use(sanitizeBodyMiddleware); // ✅ Input sanitization
```

### 2. Adding Rate Limiting to Endpoints

```javascript
// controllers/authController.js
const rateLimiter = require('../utils/rateLimiter');

exports.login = async (req, res, next) => {
  try {
    // Rate limit: 5 attempts per 15 minutes
    const isLimited = await rateLimiter.isLimited(
      req.ip, // identifier (IP, email, user ID, etc.)
      'login', // action type
      5, // max attempts
      900 // time window in seconds
    );
    
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many login attempts. Please try again later.',
      });
    }
    
    // ... rest of login logic
  } catch (err) {
    next(err); // Use centralized error handler
  }
};
```

### 3. Using OTP Manager

```javascript
const otpManager = require('../utils/otpManager');

// Generate and store OTP
const otpCode = await otpManager.generateAndStore(
  userEmail,
  'registration_email', // OTP type
  600 // TTL in seconds (10 minutes)
);

// Send to user (email, SMS, etc.)
await sendEmail(userEmail, `Your code: ${otpCode}`);

// Later: Verify OTP
const isValid = await otpManager.verify(
  userEmail,
  userProvidedCode,
  'registration_email'
);

if (isValid) {
  // OTP automatically deleted from storage
  console.log('Email verified!');
} else {
  return res.status(400).json({
    success: false,
    message: 'Invalid or expired code',
  });
}
```

### 4. Adding Server-Side Validation

```javascript
// routes/auth.js
const express = require('express');
const { validateRequest, registerSchema } = require('../lib/validators');
const authController = require('../controllers/authController');

router.post(
  '/register',
  validateRequest(registerSchema), // ✅ Validate before handler
  authController.register
);

// In the controller:
exports.register = async (req, res, next) => {
  // req.body is already validated and in req.validated
  const { name, username, email, phone, password } = req.validated;
  
  // Your logic here
};
```

### 5. Handling Errors Properly

```javascript
// ❌ DON'T DO THIS
exports.someHandler = async (req, res) => {
  try {
    // ...
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ DO THIS
exports.someHandler = async (req, res, next) => {
  try {
    // ...
  } catch (err) {
    next(err); // Pass to global error handler
  }
};
```

The global error handler in `server.js` will:
1. Mask sensitive data from error messages
2. Add request ID for tracing
3. Return safe error response to client
4. Log full error server-side for debugging

### 6. Using Request ID for Debugging

Every response includes `X-Request-ID` header:

```bash
curl -i http://localhost:5000/api/health

# Response includes:
# X-Request-ID: req_1720303200000_a1b2c3d4
```

Use this ID to find related logs:

```bash
grep "req_1720303200000_a1b2c3d4" logs/*.log
```

---

## Common Patterns

### Pattern 1: Authenticate + Validate + Rate Limit

```javascript
router.post('/api/action', protect, validateRequest(schema), (req, res, next) => {
  // 1. User authenticated (protect middleware)
  // 2. Request validated (validateRequest middleware)
  // 3. Next: add rate limiting in handler
  
  rateLimiter.isLimited(req.user.id, 'action', 10, 3600);
  // ... rest of handler
});
```

### Pattern 2: OTP-Protected Action

```javascript
// 1. User requests action (triggers OTP generation)
exports.startVerification = async (req, res, next) => {
  const otp = await otpManager.generateAndStore(
    req.user.email,
    'email_change',
    600
  );
  sendEmail(req.user.email, `Verify with code: ${otp}`);
  return res.json({ success: true, message: 'Verification code sent' });
};

// 2. User submits action with OTP
exports.confirmVerification = async (req, res, next) => {
  const isValid = await otpManager.verify(
    req.user.email,
    req.body.otp,
    'email_change'
  );
  if (!isValid) {
    return res.status(400).json({ success: false, message: 'Invalid OTP' });
  }
  // Proceed with action
};
```

### Pattern 3: Query with Pagination

```javascript
exports.getLeaderboard = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const skip = (page - 1) * limit;
    
    const total = await User.countDocuments({ banned: false });
    const users = await User.find({ banned: false })
      .sort({ 'stats.wins': -1 })
      .limit(limit)
      .skip(skip)
      .select('username avatar stats reputation')
      .lean();
    
    res.json({
      success: true,
      data: users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
};
```

---

## Adding New Endpoints: Complete Example

Here's how to add a new endpoint using all the best practices:

### Step 1: Define Validator

```javascript
// lib/validators.js
const updateBioSchema = z.object({
  bio: z.string().min(1).max(300),
});
```

### Step 2: Create Route Handler

```javascript
// routes/users.js
const express = require('express');
const { validateRequest, updateBioSchema } = require('../lib/validators');
const { protect } = require('../middleware/auth');
const userController = require('../controllers/userController');

router.put(
  '/me/bio',
  protect,
  validateRequest(updateBioSchema),
  userController.updateBio
);
```

### Step 3: Implement Controller

```javascript
// controllers/userController.js
exports.updateBio = async (req, res, next) => {
  try {
    // 1. Get request data (already validated)
    const { bio } = req.validated;
    
    // 2. Check rate limiting
    const isLimited = await rateLimiter.isLimited(
      req.user._id,
      'update_bio',
      10, // 10 updates
      3600 // per hour
    );
    if (isLimited) {
      return res.status(429).json({
        success: false,
        message: 'Too many profile updates. Try again later.',
      });
    }
    
    // 3. Update user
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { bio },
      { new: true }
    );
    
    // 4. Return success
    res.json({
      success: true,
      message: 'Bio updated',
      user: { id: user._id, bio: user.bio }
    });
  } catch (err) {
    next(err); // Error handler takes care of response
  }
};
```

---

## Monitoring & Debugging

### Check Server Health

```bash
curl http://localhost:5000/api/health
# {
#   "success": true,
#   "message": "ARENA X API is running",
#   "env": "development",
#   "time": "2024-07-07T02:30:00.000Z"
# }
```

### View Recent Errors

```bash
# Errors include request ID for tracing
tail -n 50 /path/to/logs/error.log | grep -E "\[req_.*\]"
```

### Test Rate Limiting

```bash
# This should fail after 5 attempts
for i in {1..10}; do
  curl -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"identifier":"test","password":"wrong"}' \
    -w "\nAttempt $i\n"
done
```

### Test Input Sanitization

```bash
curl -X POST http://localhost:5000/api/messages/send \
  -H "Content-Type: application/json" \
  -d '{"content":"<script>alert(1)</script>test"}'

# Should receive sanitized content (HTML entities)
```

---

## Environment Variables

Required env vars (checked at startup):

```bash
NODE_ENV=development
PORT=5000
JWT_SECRET=<32+ character random string>
MONGO_URI=mongodb://localhost:27017/arena-x
REDIS_URL=redis://localhost:6379
CLIENT_URL=http://localhost:3000
```

Generate a strong JWT_SECRET:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Common Errors & Solutions

### Error: "JWT_SECRET must be at least 32 characters"
**Solution**: Generate new secret or update `.env` with longer value

### Error: "Too many requests (429)"
**Solution**: Rate limit triggered. Wait for window to expire or implement rate limit reset

### Error: "Invalid or expired verification code"
**Solution**: OTP expired or was already used. Request a new OTP

### Error: "Request ID not found in X-Request-ID header"
**Solution**: This shouldn't happen. Check if middleware is properly loaded in `server.js`

---

## Next Steps

1. ✅ Deploy these changes to staging
2. ✅ Run through security test checklist
3. ✅ Monitor logs for any errors
4. ✅ Deploy to production
5. ⏭️ Migrate remaining endpoints to use new validators
6. ⏭️ Consolidate to PostgreSQL-only
7. ⏭️ Add audit logging for sensitive operations
