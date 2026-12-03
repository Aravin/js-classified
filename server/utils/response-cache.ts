interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Tiny in-process TTL cache. Cloud Run can run multiple instances, so this is
 * best-effort: it exists to absorb crawler bursts and repeated SSR renders
 * between Neon wake-ups, not to be a source of truth.
 */
export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries = 500,
  ) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh insertion order so frequently used keys survive eviction.
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }

    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

/** Public listing responses are safe to serve stale for a few seconds. */
export const listingsCache = new TtlCache<unknown>(30_000, 500);

export function clearListingCache(): void {
  listingsCache.clear();
}
