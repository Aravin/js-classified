<script lang="ts">
  import Icon from '@iconify/svelte';
  import { locations } from '$lib/locations';
  import { categories } from '$lib/categories/categories';

  export let total: number;
  export let location: string | null | undefined = undefined;
  export let category: string | null | undefined = undefined;
  export let searchTerm: string | null | undefined = undefined;
</script>

<div class="mb-4 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
  <span class="text-base font-bold text-base-content">{total} results found</span>

  {#if searchTerm !== null && searchTerm !== undefined}
    <span class="text-base-content/30">•</span>
    <div class="flex items-center gap-1 text-base-content/60">
      <Icon icon="material-symbols:search" class="text-base" />
      <span>for "{searchTerm}"</span>
    </div>
  {/if}

  {#if location !== null && location !== undefined}
    <span class="text-base-content/30">•</span>
    <div class="flex items-center gap-1 text-base-content/60">
      <Icon icon="material-symbols:location-on" class="text-base" />
      <span>in {locations.find((loc) => loc.key.toString() === location)?.value || ''}</span>
    </div>
  {/if}

  {#if category !== null && category !== undefined}
    <span class="text-base-content/30">•</span>
    <div class="flex items-center gap-1 text-base-content/60">
      <Icon icon="material-symbols:category" class="text-base" />
      <span>in {categories.find((cat) => cat.key.toString() === category)?.value || ''}</span>
    </div>
  {/if}
</div>
