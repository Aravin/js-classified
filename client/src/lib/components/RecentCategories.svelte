<script lang="ts">
  import { onMount } from 'svelte';
  import { config } from '$lib/config';
  import type { ListingType, CategoryType } from '$lib/types';
  import { categories as categoriesData } from '$lib/categories/categories';
  import Icon from '@iconify/svelte';
  import { SvelteURLSearchParams, SvelteMap } from 'svelte/reactivity';

  interface CategoryCount {
    category: CategoryType;
    count: number;
  }

  let categories: CategoryCount[] = [];
  let isLoading = true;
  let error: string | null = null;
  const skeletonSlots = [...Array(6).keys()];

  onMount(async () => {
    try {
      const searchParams = new SvelteURLSearchParams();
      searchParams.set('limit', '200');
      searchParams.set('sortBy', 'createdAt');
      searchParams.set('order', 'desc');

      const response = await fetch(`${config.api.baseUrl}/listings?${searchParams.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch recent listings');
      }

      const result = await response.json();
      const listings: ListingType[] = result.listings || [];

      // Group by category and count
      const categoryMap = new SvelteMap<number, CategoryCount>();

      listings.forEach((listing: ListingType & { categoryId?: number }) => {
        // Check if listing has categoryId directly or category object
        const categoryId =
          (listing as ListingType & { categoryId?: number }).categoryId || listing.category?.key;

        if (categoryId) {
          // Find the matching category from our categories array
          const categoryObj = categoriesData.find((cat) => cat.key === categoryId);

          if (categoryObj) {
            if (categoryMap.has(categoryId)) {
              categoryMap.get(categoryId)!.count++;
            } else {
              // Convert to CategoryType format
              categoryMap.set(categoryId, {
                category: {
                  key: categoryObj.key,
                  value: categoryObj.value,
                  slug: categoryObj.slug,
                },
                count: 1,
              });
            }
          }
        }
      });

      // Convert to array, sort by count, and take top 10
      categories = Array.from(categoryMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    } catch (err) {
      console.error('Error fetching recent categories:', err);
      error = err instanceof Error ? err.message : 'Failed to load recent categories';
    } finally {
      isLoading = false;
    }
  });
</script>

{#if isLoading}
  <div>
    <h2 class="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight">
      <Icon icon="material-symbols:category" class="text-primary" />
      Popular categories
    </h2>
    <div class="space-y-1 rounded-2xl border border-base-200 bg-base-100 p-4">
      {#each skeletonSlots as n (n)}
        <div class="h-9 animate-pulse rounded-lg bg-base-200/70"></div>
      {/each}
    </div>
  </div>
{:else if error}
  <div
    class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-base-300 py-8 text-center text-error"
  >
    <Icon icon="material-symbols:error-outline" class="mb-2 text-4xl" />
    <p>{error}</p>
  </div>
{:else if categories.length > 0}
  <div class="mb-8">
    <h2 class="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight">
      <Icon icon="material-symbols:category" class="text-primary" />
      Popular categories
    </h2>
    <div class="rounded-2xl border border-base-200 bg-base-100 p-4">
      <ul class="space-y-1">
        {#each categories as { category } (category.key)}
          <li>
            <a
              href="/category/{category.slug}?category={category.key}"
              class="block rounded-lg px-3 py-2 text-sm font-medium text-base-content transition-colors duration-200 hover:bg-base-200 hover:text-primary"
            >
              {category.value}
            </a>
          </li>
        {/each}
      </ul>
    </div>
  </div>
{/if}
