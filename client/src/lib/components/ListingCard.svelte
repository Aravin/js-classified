<script lang="ts">
  import type { ListingType } from '$lib/types';
  import Icon from '@iconify/svelte';
  import { formatCurrency, getExpiryDate } from '$lib/utils';

  export let listing: ListingType;
</script>

<a
  href="/list/{listing.slug}"
  class="group flex flex-col overflow-hidden rounded-2xl border border-base-200/70 bg-base-100 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
>
  <figure class="relative aspect-video overflow-hidden bg-base-200/60">
    {#if listing.images?.[0]}
      <img
        src={listing.images[0].path}
        alt={listing.title}
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    {:else}
      <div class="flex h-full w-full items-center justify-center">
        <Icon icon="material-symbols:image" class="text-5xl text-base-content/20" />
      </div>
    {/if}
    {#if listing.externalLink}
      <div
        class="badge badge-accent absolute right-2 top-2 flex items-center gap-1 font-semibold shadow-sm"
      >
        <Icon icon="material-symbols:open-in-new" class="h-3 w-3" />
        <span>OLX</span>
      </div>
    {/if}
  </figure>
  <div class="flex flex-1 flex-col gap-1.5 p-4">
    <h2
      class="line-clamp-2 text-base font-semibold leading-snug transition-colors group-hover:text-primary"
    >
      {listing.title}
    </h2>
    {#if listing.price}
      <p class="text-lg font-bold text-primary">
        {formatCurrency(Number(listing.price))}
      </p>
    {/if}
    <div class="mt-auto flex flex-col gap-1 pt-2 text-sm text-base-content/60">
      <div class="flex items-center gap-1.5">
        <Icon icon="material-symbols:location-on" class="h-4 w-4" />
        <span class="truncate">{listing.location.name}, {listing.location.state}</span>
      </div>
      <div class="flex items-center gap-1.5">
        <Icon icon="material-symbols:schedule" class="h-4 w-4" />
        <span>{getExpiryDate(listing.createdAt)}</span>
      </div>
    </div>
  </div>
</a>
