const { z } = require('zod');

// ─── AUTH ─────────────────────────────────────────────────────

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50),
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(20)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().min(7, 'Invalid phone number').max(15).optional(),
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .max(128)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and numbers'),
  code: z.string().optional(),
  mobileCode: z.string().length(6, 'OTP must be 6 digits').optional(),
});

const loginSchema = z.object({
  identifier: z.string().min(1, 'Please provide email, phone, or username'),
  password: z.string().min(1, 'Password is required'),
});

const verify2FASchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  code: z.string().length(6, 'Code must be 6 digits'),
});

const sendOtpSchema = z.object({
  email: z.string().email('Invalid email').optional(),
  phone: z.string().optional(),
  username: z.string().optional(),
  channel: z.enum(['sms', 'whatsapp']).default('sms').optional(),
});

const sendMobileOtpSchema = z.object({
  phone: z.string().min(7, 'Invalid phone number'),
  username: z.string().min(3, 'Invalid username'),
  channel: z.enum(['sms', 'whatsapp']).default('sms'),
});

const forgotPasswordSchema = z.object({
  email: z.string().min(1).optional(),
  identifier: z.string().min(1).optional(),
  method: z.enum(['email', 'phone', 'sms', 'whatsapp']).default('email'),
  channel: z.enum(['sms', 'whatsapp']).default('sms'),
}).refine(data => data.email || data.identifier, {
  message: 'Please provide email, username, or phone number',
  path: ['email']
});

const resetPasswordSchema = z.object({
  email: z.string().min(1).optional(),
  identifier: z.string().min(1).optional(),
  code: z.string().min(5, 'Invalid reset code'),
  newPassword: z.string()
    .min(6, 'Password must be at least 6 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and numbers'),
}).refine(data => data.email || data.identifier, {
  message: 'Please provide email or phone number',
  path: ['email']
});

const sendProfileEmailOTPSchema = z.object({
  email: z.string().email('Invalid email').optional(),
});

const verifyProfileEmailOTPSchema = z.object({
  code: z.string().length(6, 'Code must be 6 digits'),
});

// ─── USER PROFILE ─────────────────────────────────────────────

const updateProfileSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  bio: z.string().max(300).optional(),
  avatar: z.string().url('Invalid URL').optional(),
  region: z.string().optional(),
  playstyle: z.string().optional(),
  status: z.enum(['online', 'dnd', 'invisible']).optional(),
  youtubeLink: z.string().url().optional().or(z.literal('')),
  instagramLink: z.string().url().optional().or(z.literal('')),
  twitchLink: z.string().url().optional().or(z.literal('')),
  twitterLink: z.string().url().optional().or(z.literal('')),
  discordLink: z.string().optional(),
}).strict();

// ─── WALLET ───────────────────────────────────────────────────

const depositSchema = z.object({
  amount: z.number().positive('Amount must be positive').int('Amount must be a whole number'),
});

const withdrawSchema = z.object({
  amount: z.number().positive('Amount must be positive').int('Amount must be a whole number'),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  accountHolder: z.string().optional(),
  upiId: z.string().optional(),
});

// ─── MESSAGE ──────────────────────────────────────────────────

const sendMessageSchema = z.object({
  recipientId: z.string().optional(),
  clanId: z.string().optional(),
  groupId: z.string().optional(),
  channel: z.enum(['DM', 'CLAN', 'GROUP', 'TOURNAMENT', 'GLOBAL']).default('DM'),
  content: z.string().min(1, 'Message cannot be empty').max(2000),
});

/**
 * Validation middleware factory
 */
function validateRequest(schema) {
  return (req, res, next) => {
    try {
      const validated = schema.parse(req.body);
      req.validated = validated;
      next();
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: err.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
      }
      next(err);
    }
  };
}

module.exports = {
  // Schemas
  registerSchema,
  loginSchema,
  verify2FASchema,
  sendOtpSchema,
  sendMobileOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  sendProfileEmailOTPSchema,
  verifyProfileEmailOTPSchema,
  updateProfileSchema,
  depositSchema,
  withdrawSchema,
  sendMessageSchema,
  
  // Middleware
  validateRequest,
};
