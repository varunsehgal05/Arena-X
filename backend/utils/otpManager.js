const redis = require('redis');
const crypto = require('crypto');

class OTPManager {
  constructor() {
    this.client = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      socket: {
        reconnectStrategy: (retries) => Math.min(retries * 50, 500),
      },
    });

    this.client.on('error', (err) => {
      if (process.env.NODE_ENV !== 'test') console.error('Redis OTP Manager Error:', err);
    });
    this.client.on('connect', () => {
      if (process.env.NODE_ENV !== 'test') console.log('✅ Redis OTP Manager connected');
    });
    
    this.fallbackStore = new Map();
    this.connect();
  }

  async connect() {
    try {
      await this.client.connect();
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') console.error('Failed to connect to Redis:', err);
      // Fallback to in-memory (dev mode)
      this.fallbackStore = new Map();
    }
  }

  async generateAndStore(identifier, type = 'registration', ttlSeconds = 600) {
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const key = `otp:${type}:${identifier}`;

    try {
      await this.client.setEx(key, ttlSeconds, otpCode);
    } catch (err) {
      // Fallback to in-memory
      this.fallbackStore.set(key, { code: otpCode, expires: Date.now() + ttlSeconds * 1000 });
    }

    return otpCode;
  }

  async verify(identifier, code, type = 'registration') {
    const key = `otp:${type}:${identifier}`;

    try {
      const storedCode = await this.client.get(key);
      if (!storedCode) return false;
      
      const isValid = storedCode === code.trim();
      if (isValid) {
        await this.client.del(key); // Delete after verification
      }
      return isValid;
    } catch (err) {
      // Fallback to in-memory
      const stored = this.fallbackStore.get(key);
      if (!stored) return false;
      
      const isValid = stored.code === code.trim() && stored.expires > Date.now();
      if (isValid) {
        this.fallbackStore.delete(key);
      }
      return isValid;
    }
  }

  async invalidate(identifier, type = 'registration') {
    const key = `otp:${type}:${identifier}`;
    try {
      await this.client.del(key);
    } catch (err) {
      this.fallbackStore.delete(key);
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.quit();
    }
  }
}

module.exports = new OTPManager();
