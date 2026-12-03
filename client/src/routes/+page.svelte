<script lang="ts">
  import { categories } from '$lib/categories/categories';
  import type { Category } from '$lib/categories/categories';
  import { locations } from '$lib/locations';
  import RecentListings from '$lib/components/RecentListings.svelte';
  import RecentLocations from '$lib/components/RecentLocations.svelte';
  import RecentCategories from '$lib/components/RecentCategories.svelte';
  import Icon from '@iconify/svelte';

  // Hero feature strip — counts are derived from real data so they stay accurate
  const heroFeatures = [
    { icon: 'material-symbols:sell', title: '100% free', subtitle: 'No fees to post your ads' },
    {
      icon: 'material-symbols:category',
      title: `${categories.length} categories`,
      subtitle: 'From mobiles to real estate',
    },
    {
      icon: 'material-symbols:location-on',
      title: `${locations.length} locations`,
      subtitle: 'Cities & towns across India',
    },
    {
      icon: 'material-symbols:handshake',
      title: 'Deal directly',
      subtitle: 'Contact buyers & sellers',
    },
  ];

  // Group categories by their parent category
  const groupedCategories = categories.reduce(
    (acc, category) => {
      const [parent] = category.display.split(' > ');
      if (!acc[parent]) {
        acc[parent] = [];
      }
      acc[parent].push(category);
      return acc;
    },
    {} as Record<string, Category[]>,
  );

  // Track expanded categories
  let expandedCategories: Record<string, boolean> = {};

  function toggleCategory(key: string) {
    expandedCategories[key] = !expandedCategories[key];
    expandedCategories = expandedCategories; // Trigger reactivity
  }

  // Category icons mapping
  const categoryIcons: Record<string, string> = {
    'Mobiles & Tablets': 'material-symbols:smartphone',
    'Computers & Laptops': 'material-symbols:computer',
    'Electronics & Appliances': 'material-symbols:devices',
    'Real Estate': 'material-symbols:home',
    'Vehicles & parts': 'material-symbols:directions-car',
    'Home & Furniture': 'material-symbols:chair',
    Fashion: 'material-symbols:checkroom',
    'Home Services': 'material-symbols:build',
    Jobs: 'material-symbols:work',
    'Books & Magazines': 'material-symbols:menu-book',
    'Hobbies & Sports': 'material-symbols:sports-soccer',
    Pets: 'material-symbols:pets',
  };

  // Category gradient colors
  const categoryGradients: Record<string, string> = {
    'Mobiles & Tablets': 'from-blue-500 to-cyan-500',
    'Computers & Laptops': 'from-purple-500 to-indigo-500',
    'Electronics & Appliances': 'from-green-500 to-emerald-500',
    'Real Estate': 'from-orange-500 to-red-500',
    'Vehicles & parts': 'from-red-500 to-pink-500',
    'Home & Furniture': 'from-amber-500 to-orange-500',
    Fashion: 'from-pink-500 to-rose-500',
    'Home Services': 'from-teal-500 to-cyan-500',
    Jobs: 'from-slate-500 to-gray-500',
    'Books & Magazines': 'from-yellow-500 to-amber-500',
    'Hobbies & Sports': 'from-lime-500 to-green-500',
    Pets: 'from-violet-500 to-purple-500',
  };

  function getCategoryIcon(category: string): string {
    return categoryIcons[category] || 'material-symbols:category';
  }

  function getCategoryGradient(category: string): string {
    return categoryGradients[category] || 'from-primary to-primary-focus';
  }
</script>

<svelte:head>
  <title>locful — Your Local Marketplace to Buy & Sell in India</title>
  <meta
    name="description"
    content="Find and post free classified ads in India. Browse listings for electronics, vehicles, real estate, jobs, furniture and more on locful.com."
  />
</svelte:head>

<!-- Hero Section -->
<section
  class="relative mb-12 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary shadow-lg md:mb-16"
>
  <!-- Soft static background orbs -->
  <div class="absolute inset-0 overflow-hidden">
    <div class="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-secondary/40 blur-3xl"></div>
    <div class="absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-accent/30 blur-3xl"></div>
  </div>

  <div class="container relative z-10 mx-auto px-6 py-14 text-center md:py-20">
    <div class="mx-auto max-w-3xl">
      <!-- Badge -->
      <div
        class="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-sm"
      >
        <Icon icon="material-symbols:verified" class="h-4 w-4 text-white" />
        <span class="text-sm font-medium text-white">Your trusted local marketplace</span>
      </div>

      <!-- Main Heading -->
      <h1 class="mb-4 text-4xl font-extrabold leading-tight tracking-tight text-white md:text-6xl">
        Find everything you need, near you
      </h1>

      <!-- Subheading -->
      <p class="mx-auto mb-8 max-w-xl text-base text-white/80 md:text-lg">
        Buy, sell, and discover classifieds in your neighborhood. Post free ads and connect with
        buyers and sellers around you.
      </p>

      <!-- CTA Buttons -->
      <div class="flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a
          href="/search"
          class="btn h-12 rounded-full border-0 bg-white px-8 text-base font-semibold text-primary no-underline shadow-lg hover:bg-white/90"
        >
          <Icon icon="material-symbols:search" class="h-5 w-5" />
          Browse listings
        </a>
        <a
          href="/post-ad"
          class="btn h-12 rounded-full border-white/40 bg-white/10 px-8 text-base font-semibold text-white no-underline backdrop-blur-sm hover:border-white/60 hover:bg-white/20"
        >
          <Icon icon="material-symbols:add-circle" class="h-5 w-5" />
          Post free ad
        </a>
      </div>

      <!-- Why locful -->
      <div
        class="mt-12 grid grid-cols-1 gap-4 border-t border-white/15 pt-8 text-left sm:grid-cols-2 md:grid-cols-4 md:gap-6"
      >
        {#each heroFeatures as feature (feature.title)}
          <div class="flex items-center gap-3">
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur-sm"
            >
              <Icon icon={feature.icon} class="h-5 w-5 text-white" />
            </span>
            <div>
              <div class="text-sm font-semibold text-white">{feature.title}</div>
              <div class="text-xs text-white/70">{feature.subtitle}</div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<!-- Recent Listings Section -->
<section class="mb-12 md:mb-16">
  <div class="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
    <div>
      <h2 class="text-2xl font-bold tracking-tight text-base-content md:text-3xl">
        Fresh recommendations
      </h2>
      <p class="mt-1 text-sm text-base-content/60 md:text-base">
        Discover the latest and most popular listings in your area
      </p>
    </div>
    <a
      href="/search"
      class="hover:text-primary-focus group inline-flex items-center gap-1.5 text-sm font-semibold text-primary no-underline transition-colors md:text-base"
    >
      View all
      <Icon
        icon="material-symbols:arrow-forward"
        class="h-4 w-4 transition-transform group-hover:translate-x-1"
      />
    </a>
  </div>

  <div class="grid grid-cols-1 gap-8 lg:grid-cols-3">
    <div class="lg:col-span-2">
      <RecentListings />
    </div>
    <div class="space-y-8">
      <RecentLocations />
      <RecentCategories />
    </div>
  </div>
</section>

<!-- Categories Section -->
<section class="mb-8">
  <div class="mb-6">
    <h2 class="text-2xl font-bold tracking-tight text-base-content md:text-3xl">
      Browse categories
    </h2>
    <p class="mt-1 text-sm text-base-content/60 md:text-base">
      Explore our wide range of categories to find exactly what you're looking for
    </p>
  </div>

  <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {#each Object.entries(groupedCategories) as [parentCategory, items] (parentCategory)}
      {@const expandedKey = `expanded-${parentCategory}`}
      {@const isExpanded = expandedCategories[expandedKey]}
      <div class="group relative">
        <!-- Main Category Card -->
        <div
          class="relative overflow-hidden rounded-2xl border border-base-200/70 bg-base-100 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
        >
          <!-- Gradient Accent Bar -->
          <div
            class="absolute left-0 right-0 top-0 h-1.5 bg-gradient-to-r {getCategoryGradient(
              parentCategory,
            )}"
          ></div>

          <div class="p-5">
            <!-- Header with Icon -->
            <div class="mb-4 flex items-start gap-4">
              <div
                class="rounded-xl bg-gradient-to-br p-3 {getCategoryGradient(
                  parentCategory,
                )} shadow-md"
              >
                <Icon icon={getCategoryIcon(parentCategory)} class="h-6 w-6 text-white" />
              </div>
              <div class="min-w-0 flex-1">
                <h3 class="mb-0.5 text-base font-bold text-base-content group-hover:text-primary">
                  {parentCategory}
                </h3>
                <p class="text-xs font-medium text-base-content/50">{items.length} categories</p>
              </div>
            </div>

            <!-- Subcategories List -->
            <div class="space-y-1">
              {#each items.slice(0, 4) as item (item.key)}
                <a
                  href="/category/{item.slug}?category={item.key}"
                  class="group/item block rounded-lg px-3 py-1.5 text-sm font-medium text-base-content/70 transition-colors hover:bg-primary/5 hover:text-primary"
                >
                  <span class="flex items-center gap-2">
                    <span
                      class="h-1.5 w-1.5 rounded-full bg-primary/30 transition-colors group-hover/item:bg-primary"
                    ></span>
                    {item.value}
                  </span>
                </a>
              {/each}

              {#if items.length > 4}
                <!-- Expanded items (shown when expanded) -->
                {#if isExpanded}
                  <div class="space-y-1">
                    {#each items.slice(4) as item (item.key)}
                      <a
                        href="/category/{item.slug}?category={item.key}"
                        class="group/item block rounded-lg px-3 py-1.5 text-sm font-medium text-base-content/70 transition-colors hover:bg-primary/5 hover:text-primary"
                      >
                        <span class="flex items-center gap-2">
                          <span
                            class="h-1.5 w-1.5 rounded-full bg-primary/30 transition-colors group-hover/item:bg-primary"
                          ></span>
                          {item.value}
                        </span>
                      </a>
                    {/each}
                  </div>
                {/if}

                <button
                  on:click={() => toggleCategory(expandedKey)}
                  class="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5"
                >
                  {#if isExpanded}
                    <Icon icon="material-symbols:expand-less" class="h-5 w-5" />
                    Show less
                  {:else}
                    <Icon icon="material-symbols:expand-more" class="h-5 w-5" />
                    View all {items.length} subcategories
                  {/if}
                </button>
              {/if}
            </div>
          </div>
        </div>
      </div>
    {/each}
  </div>
</section>
