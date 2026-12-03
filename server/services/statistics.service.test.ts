import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StatisticsService } from './statistics.service';

describe('StatisticsService.getDailyStatistics', () => {
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      user: { count: vi.fn().mockResolvedValue(3) },
      listing: { count: vi.fn().mockResolvedValue(12) },
      crawlerLog: {
        count: vi
          .fn()
          .mockImplementation(async ({ where }: any) => (where?.status === 'FAILED' ? 1 : 4)),
        findFirst: vi.fn().mockResolvedValue({
          targetName: 'Chennai - car',
          message: 'Category page scrape failed: SCRAPE_ALL_ENGINES_FAILED',
          timestamp: new Date('2026-12-02T19:30:05Z'),
        }),
      },
    };
  });

  it('includes crawler run counts for the report day', async () => {
    const service = new StatisticsService(mockPrisma);
    const stats = await service.getDailyStatistics(new Date('2026-12-02T10:00:00Z'));

    expect(stats.crawlerRuns).toBe(4);
    expect(stats.crawlerFailedRuns).toBe(1);
  });

  it('summarises the most recent failure of the day', async () => {
    const service = new StatisticsService(mockPrisma);
    const stats = await service.getDailyStatistics(new Date('2026-12-02T10:00:00Z'));

    expect(stats.lastCrawlFailure).not.toBeNull();
    expect(stats.lastCrawlFailure?.targetName).toBe('Chennai - car');
    expect(stats.lastCrawlFailure?.message).toContain('Category page scrape failed');
  });

  it('reports a null failure when every run succeeded', async () => {
    mockPrisma.crawlerLog.count = vi
      .fn()
      .mockImplementation(async ({ where }: any) => (where?.status === 'FAILED' ? 0 : 2));
    mockPrisma.crawlerLog.findFirst = vi.fn().mockResolvedValue(null);

    const service = new StatisticsService(mockPrisma);
    const stats = await service.getDailyStatistics(new Date('2026-12-02T10:00:00Z'));

    expect(stats.crawlerRuns).toBe(2);
    expect(stats.crawlerFailedRuns).toBe(0);
    expect(stats.lastCrawlFailure).toBeNull();
  });

  it('defaults a null log message to an empty string', async () => {
    mockPrisma.crawlerLog.findFirst = vi.fn().mockResolvedValue({
      targetName: 'Chennai - car',
      message: null,
      timestamp: new Date('2026-12-02T19:30:05Z'),
    });

    const service = new StatisticsService(mockPrisma);
    const stats = await service.getDailyStatistics(new Date('2026-12-02T10:00:00Z'));

    expect(stats.lastCrawlFailure?.message).toBe('');
  });
});
