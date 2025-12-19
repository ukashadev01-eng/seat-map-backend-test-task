import { LRUCache as LRUCacheLib } from "lru-cache";

export class LRUCache<V extends {}> {
  private cache: LRUCacheLib<string, V>;
  private hits: number = 0;
  private misses: number = 0;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(capacity: number = 100, ttl: number = 60000) {
    this.cache = new LRUCacheLib<string, V>({
      max: capacity,
      ttl: ttl,
      updateAgeOnGet: true, // Update TTL on access (like our custom implementation)
      updateAgeOnHas: false,
    });

    // Background cleanup is handled automatically by lru-cache
    // But we can still run periodic cleanup if needed
    this.startCleanup();
  }

  private startCleanup(): void {
    // lru-cache handles expiration automatically, but we'll keep
    // a periodic cleanup to ensure expired entries are removed
    this.cleanupInterval = setInterval(() => {
      this.cache.purgeStale();
    }, 5000); // Cleanup every 5 seconds
  }

  get(key: string): V | null {
    const value = this.cache.get(key);

    if (value === undefined) {
      this.misses++;
      return null;
    }

    this.hits++;
    return value;
  }

  set(key: string, value: V): void {
    this.cache.set(key, value);
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
  }

  getStats() {
    return {
      hits: this.hits,
      misses: this.misses,
      size: this.cache.size,
    };
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.cache.clear();
  }
}
