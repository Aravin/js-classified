import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FirecrawlClient } from './firecrawl.client';

const mockFetch = vi.fn();

describe('FirecrawlClient (v2 API)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch);
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('scrapes using the v2 endpoint with plain string formats', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true, data: { markdown: '# Hello' } }),
    });

    const client = new FirecrawlClient('test-key');
    const result = await client.scrape('https://example.com', ['markdown', 'html']);

    expect(result.data.markdown).toBe('# Hello');
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('https://api.firecrawl.dev/v2/scrape');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      url: 'https://example.com',
      maxAge: 0,
      formats: ['markdown', 'html'],
    });
  });

  it('sends JSON extraction as a v2 format object and reads data.json', async () => {
    const extracted = { title: 'A car', price: 450000 };
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true, data: { json: extracted } }),
    });

    const client = new FirecrawlClient('test-key');
    const schema = { type: 'object', properties: { title: { type: 'string' } } };
    const result = await client.scrapeAndExtract('https://example.com/item', schema, 'Extract it');

    expect(result).toEqual(extracted);

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('https://api.firecrawl.dev/v2/scrape');
    expect(JSON.parse(init.body)).toEqual({
      url: 'https://example.com/item',
      maxAge: 0,
      formats: [{ type: 'json', schema, prompt: 'Extract it' }],
    });

    // v1-only options must not be sent anymore.
    expect(JSON.parse(init.body).jsonOptions).toBeUndefined();
  });

  it('throws when the v2 response has no structured JSON', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true, data: { markdown: 'nope' } }),
    });

    const client = new FirecrawlClient('test-key');

    await expect(
      client.scrapeAndExtract('https://example.com', { type: 'object' }),
    ).rejects.toThrow('did not return structured JSON');
  });

  it('throws with the status and body when a scrape fails', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 429,
      text: () => Promise.resolve('rate limited'),
    });

    const client = new FirecrawlClient('test-key');

    await expect(client.scrape('https://example.com')).rejects.toThrow(
      'Firecrawl scrape request failed (429): rate limited',
    );
  });

  it('reads camelCase credit usage from the v2 team endpoint', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          success: true,
          data: { remainingCredits: 42, billingPeriodEnd: '2026-12-31T23:59:59Z' },
        }),
    });

    const client = new FirecrawlClient('test-key');
    const usage = await client.getCreditUsage();

    expect(usage).toEqual({
      remainingCredits: 42,
      billingPeriodEnd: '2026-12-31T23:59:59Z',
    });
    expect(mockFetch.mock.calls[0][0]).toBe('https://api.firecrawl.dev/v2/team/credit-usage');
  });

  it('returns null instead of throwing when credit usage cannot be fetched', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
    });

    const client = new FirecrawlClient('test-key');

    await expect(client.getCreditUsage()).resolves.toBeNull();
  });
});
