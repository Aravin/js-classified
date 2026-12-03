<script lang="ts">
  import type { ListingType } from '$lib/types';
  import ListingCard from './ListingCard.svelte';
  import Icon from '@iconify/svelte';

  export let listings: ListingType[];
</script>

{#if listings.length > 0}
  <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {#each listings as listing (listing.id)}
      <ListingCard {listing} />
    {/each}
  </div>
{:else}
  <div
    class="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-base-300 py-16 text-center"
  >
    <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-base-200">
      <Icon icon="material-symbols:search-off" class="text-3xl text-base-content/40" />
    </div>
    <p class="text-lg font-semibold text-base-content">No listings found</p>
    <p class="mt-1 text-sm text-base-content/60">Try adjusting your filters or search term</p>
  </div>
{/if}
