import type { PageLoad } from './$types';
import { buildRewardsExamples, fetchLeaderboard, fetchRewardsCatalog } from '$lib/rewards';

// Leaderboard/rewards change slowly and are crawled regularly.
export const config = {
  isr: {
    expiration: 60,
    // Keep the month/all leaderboard variants cached separately.
    allowQuery: ['period'],
  },
};

export const load: PageLoad = async ({ url, fetch }) => {
  const period = url.searchParams.get('period') === 'month' ? 'month' : 'all';

  const [rewards, leaderboard] = await Promise.all([
    fetchRewardsCatalog(fetch).catch((error) => {
      console.error('Failed to load rewards catalog', error);
      return [];
    }),
    fetchLeaderboard(fetch, period, 20).catch((error) => {
      console.error('Failed to load leaderboard', error);
      return [];
    }),
  ]);

  return {
    rewards,
    examples: buildRewardsExamples(rewards),
    leaderboard,
    period,
  };
};
