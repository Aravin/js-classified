export interface CrawledListing {
  title: string;
  description: string;
  price: number;
  images: string[];
  externalLink: string;
  locationName: string;
  categorySlug: string;
}

/**
 * Result of a crawler source operation, including the Firecrawl credits it
 * consumed so callers can keep budget accounting accurate.
 */
export interface CrawlerSourceResult<T> {
  data: T;
  creditsUsed: number;
}

export interface CrawlerSource {
  name: string;
  baseUrl: string;

  /**
   * Scrapes a category page to find listing URLs.
   *
   * @param categoryUrl The category page URL.
   * @param limit Max URLs to extract.
   * @returns The absolute listing URLs and the credits consumed.
   */
  getListingUrls(categoryUrl: string, limit: number): Promise<CrawlerSourceResult<string[]>>;

  /**
   * Scrapes and extracts full details of a specific listing.
   *
   * @param listingUrl The URL of the listing page.
   * @param locationName The corresponding locful location name.
   * @param categorySlug The corresponding locful category slug.
   * @returns The structured CrawledListing and the credits consumed.
   */
  getListingDetails(
    listingUrl: string,
    locationName: string,
    categorySlug: string,
  ): Promise<CrawlerSourceResult<CrawledListing>>;
}
