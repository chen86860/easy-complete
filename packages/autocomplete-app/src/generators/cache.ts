const MAX_CACHE_ENTRIES = 500;

class CacheEntry<T> {
  private lastFetch = 0;

  private promise: Promise<T> | undefined = undefined;

  value: T | undefined = undefined;

  private isInitialized = false;

  private get isFetching() {
    return !!this.promise;
  }

  private async fetchSync(run: () => Promise<T>) {
    this.lastFetch = Date.now();
    this.promise = run();
    try {
      this.value = await this.promise;
      if (!this.isInitialized) this.isInitialized = true;
      return this.value;
    } finally {
      this.promise = undefined;
    }
  }

  private async fetchAsync(run: () => Promise<T>): Promise<T | undefined> {
    if (this.isFetching) {
      await this.promise;
      return this.value;
    }
    return this.fetchSync(run);
  }

  private async maxAgeCache(run: () => Promise<T>, maxAge: number) {
    if (Date.now() > maxAge + this.lastFetch) {
      return this.fetchAsync(run);
    }
    return this.value;
  }

  private async swrCache(run: () => Promise<T>, maxAge = 0) {
    if (!this.isFetching && Date.now() > this.lastFetch + maxAge) {
      return this.fetchAsync(run);
    }
    return this.value as T;
  }

  async entry(run: () => Promise<T>, cache: Fig.Cache): Promise<T | undefined> {
    if (!this.isInitialized) return this.fetchAsync(run);
    switch (cache.strategy || "stale-while-revalidate") {
      case "max-age":
        return this.maxAgeCache(run, cache.ttl!);
      case "stale-while-revalidate":
        // cache.ttl must be defined when no strategy is specified
        return this.swrCache(run, cache.ttl!);
      default:
        return this.fetchAsync(run);
    }
  }
}

export class Cache {
  private cache = new Map<string, CacheEntry<unknown>>();

  private getOrCreate(key: string): CacheEntry<unknown> {
    const existing = this.cache.get(key);
    if (existing) {
      // Refresh insertion order for LRU eviction.
      this.cache.delete(key);
      this.cache.set(key, existing);
      return existing;
    }
    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    const created = new CacheEntry();
    this.cache.set(key, created);
    return created;
  }

  async entry<T>(
    key: string,
    run: () => Promise<T>,
    cache: Fig.Cache,
  ): Promise<T> {
    return this.getOrCreate(key).entry(run, cache) as Promise<T>;
  }

  currentValue<T>(key: string, _cache: Fig.Cache): T | undefined {
    return this.cache.get(key)?.value as T | undefined;
  }

  clear() {
    this.cache.clear();
  }
}
