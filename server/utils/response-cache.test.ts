import { describe, expect, it, vi, afterEach } from 'vitest';
import { TtlCache } from './response-cache';

afterEach(() => {
  vi.useRealTimers();
});

describe('TtlCache', () => {
  it('returns a cached value before it expires', () => {
    const cache = new TtlCache<number>(1_000);
    cache.set('key', 42);

    expect(cache.get('key')).toBe(42);
  });

  it('drops a value after the TTL elapses', () => {
    vi.useFakeTimers();
    const cache = new TtlCache<number>(1_000);
    cache.set('key', 42);

    vi.advanceTimersByTime(1_001);

    expect(cache.get('key')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('evicts the oldest entry when at capacity', () => {
    const cache = new TtlCache<number>(10_000, 2);
    cache.set('first', 1);
    cache.set('second', 2);
    cache.set('third', 3);

    expect(cache.get('first')).toBeUndefined();
    expect(cache.get('second')).toBe(2);
    expect(cache.get('third')).toBe(3);
  });

  it('clear removes every entry', () => {
    const cache = new TtlCache<number>(10_000);
    cache.set('a', 1);
    cache.set('b', 2);

    cache.clear();

    expect(cache.size).toBe(0);
    expect(cache.get('a')).toBeUndefined();
  });
});
