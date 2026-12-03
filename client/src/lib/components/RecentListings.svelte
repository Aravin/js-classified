<script lang="ts">
  import { onMount } from 'svelte';
  import { config } from '$lib/config';
  import type { ListingType } from '$lib/types';
  import ListingGrid from './ListingGrid.svelte';
  import ListingCardSkeleton from './ListingCardSkeleton.svelte';
  import Icon from '@iconify/svelte';

  let listings: ListingType[] = [];
  let isLoading = true;
  let error: string | null = null;
  const skeletonSlots = [...Array(8).keys()];

  onMount(async () => {
    try {
      // eslint-disable-next-line svelte/prefer-svelte-reactivity
      const searchParams = new URLSearchParams();
      searchParams.set('limit', '10');
      searchParams.set('sortBy', 'createdAt');
      searchParams.set('order', 'desc');

      const response = await fetch(`${config.api.baseUrl}/listings?${searchParams.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch recent listings');
      }

      const result = await response.json();
      listings = result.listings || [];
    } catch (err) {
      console.error('Error fetching recent listings:', err);
      error = err instanceof Error ? err.message : 'Failed to load recent listings';
    } finally {
      isLoading = false;
    }
  });
</script>

{#if isLoading}
  <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {#each skeletonSlots as n (n)}
      <ListingCardSkeleton />
    {/each}
  </div>
{:else if error}
  <div
    class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-base-300 py-12 text-center text-error"
  >
    <Icon icon="material-symbols:error-outline" class="mb-2 text-4xl" />
    <p>{error}</p>
  </div>
{:else if listings.length > 0}
  <div class="mb-8">
    <h2 class="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight">
      <Icon icon="material-symbols:schedule" class="text-primary" />
      Recent listings
    </h2>
    <ListingGrid {listings} />
  </div>
{:else}
  <div class="mb-8">
    <h2 class="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight">
      <Icon icon="material-symbols:schedule" class="text-primary" />
      Recent listings
    </h2>
    <div
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-base-300 py-12 text-center text-base-content/60"
    >
      <Icon icon="material-symbols:storefront-outline" class="mb-3 text-5xl" />
      <p class="text-lg font-medium">No listings yet</p>
      <p class="mt-1 text-sm">
        Be the first to <a href="/post-ad" class="text-primary hover:underline">post an ad</a>!
      </p>
    </div>
  </div>
{/if}
