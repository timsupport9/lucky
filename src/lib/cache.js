'use strict';

class MemoryTTLCache {
  constructor() {
    this.store = new Map();
    this.tagIndex = new Map();
  }

  set(key, value, { ttlSeconds = 60, tags = [] } = {}) {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.store.set(key, { value, expiresAt, tags });

    for (const tag of tags) {
      if (!this.tagIndex.has(tag)) this.tagIndex.set(tag, new Set());
      this.tagIndex.get(tag).add(key);
    }
    return value;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.delete(key);
      return undefined;
    }
    return entry.value;
  }

  async remember(key, ttlSeconds, producerFn, tags = []) {
    const cached = this.get(key);
    if (cached !== undefined) return cached;
    const fresh = await producerFn();
    this.set(key, fresh, { ttlSeconds, tags });
    return fresh;
  }

  delete(key) {
    const entry = this.store.get(key);
    if (entry && Array.isArray(entry.tags)) {
      for (const tag of entry.tags) {
        const set = this.tagIndex.get(tag);
        if (set) {
          set.delete(key);
          if (set.size === 0) this.tagIndex.delete(tag);
        }
      }
    }
    this.store.delete(key);
  }

  invalidateTag(tag) {
    const keys = this.tagIndex.get(tag);
    if (!keys) return 0;
    let count = 0;
    for (const key of Array.from(keys)) {
      this.delete(key);
      count += 1;
    }
    return count;
  }

  clear() {
    this.store.clear();
    this.tagIndex.clear();
  }
}

module.exports = new MemoryTTLCache();
