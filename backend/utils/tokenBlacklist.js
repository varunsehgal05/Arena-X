const redis = require('redis');

class TokenBlacklist {
  constructor() {
    this.fallbackStore = new Set();
    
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
        if (process.env.NODE_ENV !== 'test') console.warn('Redis Blacklist Warning:', err.message);
      });
      this.connect();
    } else {
      if (process.env.NODE_ENV !== 'test') {
        console.log('ℹ️ REDIS_URL not configured. Token Blacklist running with in-memory fallback.');
      }
    }
  }

  async connect() {
    if (!this.client) return;
    try {
      await this.client.connect();
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') console.warn('Failed to connect to Redis for Blacklist, using in-memory fallback:', err.message);
    }
  }

  async blacklist(token, ttlSeconds = 604800) { // Default 7 days
    const key = `blacklist:${token}`;
    try {
      if (this.client && this.client.isOpen) {
        await this.client.setEx(key, Math.max(Math.ceil(ttlSeconds), 1), 'true');
      } else {
        this.fallbackStore.add(token);
        setTimeout(() => {
          this.fallbackStore.delete(token);
        }, Math.max(ttlSeconds * 1000, 1000));
      }
    } catch (err) {
      this.fallbackStore.add(token);
      setTimeout(() => {
        this.fallbackStore.delete(token);
      }, Math.max(ttlSeconds * 1000, 1000));
    }
  }

  async isBlacklisted(token) {
    const key = `blacklist:${token}`;
    try {
      if (this.client && this.client.isOpen) {
        const val = await this.client.get(key);
        return val === 'true';
      } else {
        return this.fallbackStore.has(token);
      }
    } catch (err) {
      return this.fallbackStore.has(token);
    }
  }
}

module.exports = new TokenBlacklist();
