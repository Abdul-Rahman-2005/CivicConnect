/**
 * Cache Abstraction Layer
 * In-memory fallback cache, designed to be swapped for Redis later.
 * All methods are async to maintain Redis-compatible signatures.
 */

class CacheStore {
  constructor() {
    this.store = new Map();
    this.ttls = new Map();

    // Cleanup expired entries every 60s
    this._cleanup = setInterval(() => {
      const now = Date.now();
      for (const [key, expiry] of this.ttls) {
        if (now > expiry) {
          this.store.delete(key);
          this.ttls.delete(key);
        }
      }
    }, 60000);
  }

  /**
   * Get a cached value.
   * @param {string} key
   * @returns {Promise<any|null>}
   */
  async get(key) {
    const expiry = this.ttls.get(key);
    if (expiry && Date.now() > expiry) {
      this.store.delete(key);
      this.ttls.delete(key);
      return null;
    }
    const val = this.store.get(key);
    return val !== undefined ? val : null;
  }

  /**
   * Set a cached value with TTL in seconds.
   * @param {string} key
   * @param {any} value
   * @param {number} ttlSeconds - Time to live in seconds (default 300 = 5min)
   */
  async set(key, value, ttlSeconds = 300) {
    this.store.set(key, value);
    this.ttls.set(key, Date.now() + ttlSeconds * 1000);
  }

  /**
   * Delete a cached key.
   */
  async del(key) {
    this.store.delete(key);
    this.ttls.delete(key);
  }

  /**
   * Invalidate all keys matching a pattern (simple prefix match).
   */
  async invalidate(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        this.ttls.delete(key);
      }
    }
  }

  /**
   * Get or set: returns cached value if exists, otherwise calls factory and caches.
   */
  async getOrSet(key, factory, ttlSeconds = 300) {
    const cached = await this.get(key);
    if (cached !== null) return cached;
    const value = await factory();
    await this.set(key, value, ttlSeconds);
    return value;
  }

  /**
   * Get cache stats.
   */
  stats() {
    return { size: this.store.size, type: 'in-memory' };
  }

  destroy() {
    clearInterval(this._cleanup);
    this.store.clear();
    this.ttls.clear();
  }
}

// Singleton instance
const cache = new CacheStore();

module.exports = { cache, CacheStore };
