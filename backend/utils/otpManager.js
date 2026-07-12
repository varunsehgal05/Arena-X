const redis = require('redis');
const crypto = require('crypto');

class OTPManager {
  constructor() {
    this.fallbackStore = new Map();
    
    if (process.env.REDIS_URL) {
      const isSecure = process.env.REDIS_URL.startsWith('rediss://');
      this.client = redis.createClient({
        url: process.env.REDIS_URL,
        socket: {
          reconnectStrategy: (retries) => Math.min(retries * 50, 500),
          ...(isSecure ? { tls: true, rejectUnauthorized: false } : {})
        },
      });

      this.client.on('error', (err) => {
        if (process.env.NODE_ENV !== 'test') console.error('Redis OTP Manager Error:', err);
      });
      this.client.on('connect', () => {
        if (process.env.NODE_ENV !== 'test') console.log('✅ Redis OTP Manager connected');
      });
      this.connect();
    } else {
      if (process.env.NODE_ENV !== 'test') {
        console.log('ℹ️ REDIS_URL not configured. OTP Manager running with in-memory fallback.');
      }
    }
  }

  async connect() {
    if (!this.client) return;
    try {
      await this.client.connect();
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') console.error('Failed to connect to Redis:', err);
    }
  }

  async generateAndStore(identifier, type = 'registration', ttlSeconds = 600) {
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const key = `otp:${type}:${identifier}`;

    try {
      if (this.client && this.client.isOpen) {
        await this.client.setEx(key, ttlSeconds, otpCode);
      } else {
        this.fallbackStore.set(key, { code: otpCode, expires: Date.now() + ttlSeconds * 1000 });
      }
    } catch (err) {
      this.fallbackStore.set(key, { code: otpCode, expires: Date.now() + ttlSeconds * 1000 });
    }

    return otpCode;
  }

  async verify(identifier, code, type = 'registration') {
    const key = `otp:${type}:${identifier}`;

    try {
      if (this.client && this.client.isOpen) {
        const storedCode = await this.client.get(key);
        if (!storedCode) return false;
        
        const isValid = storedCode === code.trim();
        if (isValid) {
          await this.client.del(key);
        }
        return isValid;
      } else {
        const stored = this.fallbackStore.get(key);
        if (!stored) return false;
        
        const isValid = stored.code === code.trim() && stored.expires > Date.now();
        if (isValid) {
          this.fallbackStore.delete(key);
        }
        return isValid;
      }
    } catch (err) {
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
      if (this.client && this.client.isOpen) {
        await this.client.del(key);
      } else {
        this.fallbackStore.delete(key);
      }
    } catch (err) {
      this.fallbackStore.delete(key);
    }
  }

  async disconnect() {
    if (this.client && this.client.isOpen) {
      await this.client.quit();
    }
  }
}

module.exports = new OTPManager();
