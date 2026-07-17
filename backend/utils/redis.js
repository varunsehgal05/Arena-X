const redis = require('redis');

class RedisClient {
  constructor() {
    this.fallbackStore = new Map();
    this.client = null;
    this.isOpen = false;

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
        if (process.env.NODE_ENV !== 'test') {
          console.warn('Redis Connection Error:', err.message);
        }
        this.isOpen = false;
      });

      this.client.on('connect', () => {
        this.isOpen = true;
        if (process.env.NODE_ENV !== 'test') {
          console.log('✅ Redis Client connected');
        }
      });

      this.client.on('end', () => {
        this.isOpen = false;
      });

      this.connect();
    } else {
      if (process.env.NODE_ENV !== 'test') {
        console.log('ℹ️ REDIS_URL not configured. Using in-memory Redis fallback.');
      }
    }
  }

  async connect() {
    if (!this.client) return;
    try {
      await this.client.connect();
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') {
        console.warn('Failed to connect to Redis, using in-memory fallback:', err.message);
      }
    }
  }

  async get(key) {
    try {
      if (this.client && this.isOpen) {
        return await this.client.get(key);
      }
    } catch (err) {
      // Fallback below
    }
    if (process.env.NODE_ENV === 'production') return null;
    const entry = this.fallbackStore.get(key);
    if (!entry) return null;
    if (entry.expires && entry.expires < Date.now()) {
      this.fallbackStore.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key, value, options = {}) {
    try {
      if (this.client && this.isOpen) {
        if (options.EX) {
          await this.client.setEx(key, Math.max(Math.ceil(options.EX), 1), value);
        } else {
          await this.client.set(key, value);
        }
        return;
      }
    } catch (err) {
      // Fallback below
    }
    if (process.env.NODE_ENV === 'production') return;
    const expires = options.EX ? Date.now() + options.EX * 1000 : null;
    this.fallbackStore.set(key, { value, expires });
  }

  async del(key) {
    try {
      if (this.client && this.isOpen) {
        await this.client.del(key);
        return;
      }
    } catch (err) {
      // Fallback below
    }
    if (process.env.NODE_ENV === 'production') return;
    this.fallbackStore.delete(key);
  }

  async keys(pattern) {
    try {
      if (this.client && this.isOpen) {
        return await this.client.keys(pattern);
      }
    } catch (err) {
      // Fallback below
    }
    if (process.env.NODE_ENV === 'production') return [];
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    const matching = [];
    for (const key of this.fallbackStore.keys()) {
      if (regex.test(key)) {
        const entry = this.fallbackStore.get(key);
        if (!entry.expires || entry.expires > Date.now()) {
          matching.push(key);
        }
      }
    }
    return matching;
  }

  async disconnect() {
    if (this.client) {
      await this.client.quit();
    }
  }
}

module.exports = new RedisClient();
