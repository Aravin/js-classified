<script lang="ts">
  import Icon from '@iconify/svelte';
  import { createEventDispatcher as createDispatch } from 'svelte';
  const dispatch = createDispatch<{
    blur: void;
  }>();

  export let options: { key: number; value: string; display: string }[] = [];
  export let searchTerm: string = '';
  export let placeholder: string = '';
  export let showDropdown: boolean = false;
  export let icon: string = '';
  export let error: boolean = false;

  let displayTerm: string = '';
  let isSearching: boolean = false;
  let dropdownId = `dropdown-${Math.random().toString(36).substr(2, 9)}`;
  let activeIndex = -1;

  function handleFocus() {
    showDropdown = true;
    isSearching = true;
  }

  function handleBlur() {
    setTimeout(() => {
      showDropdown = false;
      isSearching = false;
      const selectedOption = options.find((opt) => opt.value === searchTerm);
      displayTerm = selectedOption ? selectedOption.value : '';
      dispatch('blur');
      activeIndex = -1;
    }, 100);
  }

  function selectOption(option: { key: number; value: string; display: string }) {
    searchTerm = option.value;
    displayTerm = option.value;
    showDropdown = false;
    isSearching = false;
    activeIndex = -1;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!showDropdown) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        activeIndex = Math.min(activeIndex + 1, options.length - 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        activeIndex = Math.max(activeIndex - 1, -1);
        break;
      case 'Enter':
        event.preventDefault();
        if (activeIndex >= 0) {
          selectOption(options[activeIndex]);
        }
        break;
      case 'Escape':
        event.preventDefault();
        showDropdown = false;
        activeIndex = -1;
        break;
    }
  }

  function handleReset(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    searchTerm = '';
    displayTerm = '';
    showDropdown = false;
    isSearching = false;
    activeIndex = -1;
  }

  $: filteredOptions = options.filter(
    (option) =>
      option.display.toLowerCase().includes(displayTerm.toLowerCase()) ||
      option.value.toLowerCase().includes(displayTerm.toLowerCase()),
  );

  // Initialize display term with selected value
  $: if (!isSearching && searchTerm) {
    const selectedOption = options.find((opt) => opt.value === searchTerm);
    if (selectedOption && !displayTerm) {
      displayTerm = selectedOption.value;
    }
  }
</script>

<div class="searchable-select-container relative">
  <div
    class="input-group relative {icon ? 'has-icon' : ''} {searchTerm || displayTerm
      ? 'has-right-button'
      : ''}"
  >
    {#if icon}
      <span
        class="pointer-events-none absolute left-0 top-0 z-10 flex h-full w-12 items-center justify-center text-base-content/40"
        aria-hidden="true"
      >
        <Icon {icon} class="h-5 w-5" />
      </span>
    {/if}
    <input
      type="text"
      class="input input-bordered w-full rounded-full text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 {error
        ? 'input-error'
        : ''}"
      {placeholder}
      bind:value={displayTerm}
      on:focus={handleFocus}
      on:blur={handleBlur}
      on:keydown={handleKeydown}
      role="combobox"
      aria-expanded={showDropdown}
      aria-controls={dropdownId}
      aria-activedescendant={activeIndex >= 0 ? `option-${options[activeIndex].key}` : undefined}
      autocomplete="off"
    />
    {#if searchTerm || displayTerm}
      <button
        class="reset-button btn btn-circle btn-ghost btn-sm absolute right-1 top-1/2 z-10 -translate-y-1/2 hover:bg-base-200"
        type="button"
        on:mousedown={handleReset}
        aria-label="Clear selection"
        tabindex="-1"
      >
        <Icon icon="material-symbols:close" class="h-4 w-4" />
      </button>
    {/if}
  </div>

  {#if showDropdown}
    <ul
      id={dropdownId}
      class="absolute left-0 right-0 z-50 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-base-200 bg-base-100 py-1.5 shadow-lg"
      role="listbox"
    >
      {#each filteredOptions as option, i (option.key)}
        <li
          id="option-{option.key}"
          class="block cursor-pointer truncate px-4 py-2 text-sm transition-colors hover:bg-base-200 {i ===
          activeIndex
            ? 'bg-primary/10 text-primary'
            : ''} {searchTerm === option.value ? 'font-semibold text-primary' : ''}"
          role="option"
          aria-selected={searchTerm === option.value}
          on:mousedown={() => selectOption(option)}
        >
          {option.display}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .searchable-select-container {
    position: relative;
    width: 100%;
  }

  .input-group.has-icon input {
    padding-left: 3rem;
  }

  .input-group.has-right-button input {
    padding-right: 3rem;
  }

  .input-group button.reset-button {
    opacity: 0;
    transition: opacity 0.2s ease;
    pointer-events: none;
  }

  .searchable-select-container:hover .input-group button.reset-button,
  .input-group:focus-within button.reset-button {
    opacity: 1;
    pointer-events: auto;
  }
</style>
