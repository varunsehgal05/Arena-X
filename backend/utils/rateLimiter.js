const redis = require('redis');

class RateLimiter {
  constructor() {
    this.fallbackStore = new Map(); // In-memory fallback
    if (process.env.NODE_ENV !== 'test' && process.env.REDIS_URL) {
      const isSecure = process.env.REDIS_URL.startsWith('rediss://');
      this.client = redis.createClient({
        url: process.env.REDIS_URL,
        socket: {
          reconnectStrategy: (retries) => Math.min(retries * 50, 500),
          ...(isSecure ? { tls: true, rejectUnauthorized: false } : {})
        },
      });

      this.client.on('error', (err) => {
        console.error('Redis Rate Limiter Error:', err);
      });
      this.client.on('connect', () => {
        console.log('✅ Redis Rate Limiter connected');
      });
      
      this.connect();
    } else {
      if (process.env.NODE_ENV !== 'test') {
        console.log('ℹ️ REDIS_URL not configured. Rate Limiter running with in-memory fallback.');
      }
    }
  }

  async connect() {
    if (!this.client) return;
    try {
      await this.client.connect();
    } catch (err) {
      console.error('Failed to connect to Redis:', err);
    }
  }

  /**
   * Check if action is rate limited
   * @param {string} identifier - User ID, IP, or email
   * @param {string} action - Type of action (login, register, otp, etc)
   * @param {number} maxAttempts - Max allowed attempts
   * @param {number} windowSeconds - Time window in seconds
   * @returns {Promise<boolean>} - true if rate limited, false if allowed
   */
  async isLimited(identifier, action, maxAttempts = 5, windowSeconds = 900) {
    if (process.env.NODE_ENV === 'test') return false;
    const key = `ratelimit:${action}:${identifier}`;

    try {
      if (this.client && this.client.isOpen) {
        const current = await this.client.incr(key);
        
        if (current === 1) {
          // First attempt in this window
          await this.client.expire(key, windowSeconds);
        }

        return current > maxAttempts;
      }
      throw new Error('Redis client not connected');
    } catch (err) {
      // Fallback to in-memory
      const current = (this.fallbackStore.get(key)?.count || 0) + 1;
      const expireTime = Date.now() + windowSeconds * 1000;

      if (this.fallbackStore.has(key)) {
        const data = this.fallbackStore.get(key);
        data.count = current;
      } else {
        this.fallbackStore.set(key, { count: current, expires: expireTime });
      }

      // Cleanup expired entries
      if (this.fallbackStore.get(key).expires < Date.now()) {
        this.fallbackStore.delete(key);
        return false;
      }

      return current > maxAttempts;
    }
  }

  /**
   * Reset rate limit for identifier
   */
  async reset(identifier, action) {
    const key = `ratelimit:${action}:${identifier}`;
    try {
      await this.client.del(key);
    } catch (err) {
      this.fallbackStore.delete(key);
    }
  }

  /**
   * Get remaining attempts
   */
  async getRemaining(identifier, action, maxAttempts = 5) {
    const key = `ratelimit:${action}:${identifier}`;

    try {
      const current = await this.client.get(key);
      return Math.max(0, maxAttempts - (parseInt(current) || 0));
    } catch (err) {
      const current = this.fallbackStore.get(key)?.count || 0;
      return Math.max(0, maxAttempts - current);
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.quit();
    }
  }
}

module.exports = new RateLimiter();
