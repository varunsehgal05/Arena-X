const { z } = require('zod');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRE: z.string().default('7d'),
  MONGO_URI: z.string().min(10, 'MONGO_URI is required'),
  REDIS_URL: z.string().optional(),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_PHONE_NUMBER: z.string().optional(),
  MOCK_DB: z.enum(['true', 'false']).default('false'),
});

/**
 * Validate environment variables on startup
 * Throws if validation fails
 */
function validateEnv() {
  try {
    const env = envSchema.parse(process.env);
    console.log('✅ Environment variables validated successfully');
    return env;
  } catch (err) {
    console.error('❌ Environment Validation Error:', err.message);
    if (err.errors) {
      err.errors.forEach((error) => {
        console.error(`  - ${error.path.join('.')}: ${error.message}`);
      });
    } else if (err.issues) {
      err.issues.forEach((error) => {
        console.error(`  - ${error.path.join('.')}: ${error.message}`);
      });
    }
    process.exit(1);
  }
}

module.exports = { validateEnv, envSchema };
