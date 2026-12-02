import { config } from '../../config/config';

/**
 * A Firecrawl v2 output format. Plain strings select simple formats
 * (e.g. 'markdown', 'html'); objects select parameterised formats
 * (e.g. { type: 'json', prompt, schema }).
 */
export type FirecrawlFormat = string | { type: string; [key: string]: unknown };

/**
 * Credit costs for the Firecrawl operations this crawler uses. Keep these in
 * sync with https://docs.firecrawl.dev/features/scrape (billing section).
 */
export const FIRECRAWL_CREDIT_COSTS = {
  /** One standard scrape (markdown/html/rawHtml). */
  scrape: 1,
  /** One JSON extraction: 1 base scrape credit + 4 json format credits. */
  jsonExtraction: 5,
} as const;

export class FirecrawlClient {
  private apiKey: string;
  private baseUrl = 'https://api.firecrawl.dev/v2';

  constructor(apiKey?: string) {
    this.apiKey = apiKey || config.firecrawl.apiKey;
  }

  /**
   * Scrapes a page using Firecrawl.
   *
   * @param url The page URL to scrape.
   * @param formats The desired formats (e.g. ['markdown', 'html']).
   * @returns The raw response from Firecrawl.
   */
  async scrape(url: string, formats: FirecrawlFormat[] = ['markdown']): Promise<any> {
    if (!this.apiKey) {
      throw new Error(
        'Firecrawl API key is not configured. Please set FIRECRAWL_API_KEY environment variable.',
      );
    }

    const response = await fetch(`${this.baseUrl}/scrape`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url,
        // v2 caches scrapes for 2 days by default; the crawler needs to see
        // current listings, so force a fresh fetch.
        maxAge: 0,
        formats,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Firecrawl scrape request failed (${response.status}): ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Scrapes a page and extracts structured data using a JSON schema.
   *
   * @param url The page URL to scrape.
   * @param schema The JSON Schema definition for LLM structured extraction.
   * @param prompt Optional system prompt to guide extraction.
   * @returns The extracted JSON data structure.
   */
  async scrapeAndExtract<T>(url: string, schema: any, prompt?: string): Promise<T> {
    if (!this.apiKey) {
      throw new Error(
        'Firecrawl API key is not configured. Please set FIRECRAWL_API_KEY environment variable.',
      );
    }

    const response = await fetch(`${this.baseUrl}/scrape`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url,
        // Force a fresh scrape instead of Firecrawl's 2-day default cache.
        maxAge: 0,
        formats: [
          {
            type: 'json',
            schema,
            ...(prompt && { prompt }),
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Firecrawl structured extraction failed (${response.status}): ${errorText}`);
    }

    const result = await response.json();

    if (result.data && result.data.json) {
      return result.data.json as T;
    }

    throw new Error(`Firecrawl did not return structured JSON: ${JSON.stringify(result)}`);
  }

  /**
   * Fetches the current credit usage and billing period info from Firecrawl.
   * Uses Firecrawl v2 API endpoint.
   */
  async getCreditUsage(): Promise<{
    remainingCredits: number;
    billingPeriodEnd: string | null;
  } | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const response = await fetch(`${this.baseUrl}/team/credit-usage`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        console.warn(`[FirecrawlClient] Failed to fetch credit usage (${response.status})`);
        return null;
      }

      const result = await response.json();
      if (result.success && result.data) {
        return {
          remainingCredits: result.data.remainingCredits,
          billingPeriodEnd: result.data.billingPeriodEnd,
        };
      }
      return null;
    } catch (error) {
      console.error('[FirecrawlClient] Error fetching credit usage:', error);
      return null;
    }
  }
}
