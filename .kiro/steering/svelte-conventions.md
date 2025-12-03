# Svelte 4 Conventions

## Project Setup
- Use Svelte 4 with TypeScript
- Use Vite for build tooling
- Use `svelte-check` for type checking

## Component Structure

### Basic Component Pattern
```svelte
<script lang="ts">
  // Imports
  import { onMount, onDestroy } from 'svelte';
  
  // Props
  export let samples: SampleCode[] = [];
  export let maxSize: number = 10 * 1024 * 1024;
  
  // Local state
  let selectedFile: File | null = null;
  let isDragging = false;
  
  // Reactive declarations
  $: isValid = selectedFile && selectedFile.size <= maxSize;
  $: fileSize = selectedFile ? formatSize(selectedFile.size) : '';
  
  // Functions
  function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDragging = false;
    
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      selectedFile = files[0];
    }
  }
  
  function formatSize(bytes: number): string {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }
  
  // Lifecycle
  onMount(() => {
    console.log('Component mounted');
  });
  
  onDestroy(() => {
    console.log('Component destroyed');
  });
</script>

<div class="uploader" class:dragging={isDragging}>
  <input type="file" on:change={handleFileSelect} />
  {#if selectedFile}
    <p>{selectedFile.name} ({fileSize})</p>
  {:else}
    <p>Drop file here</p>
  {/if}
</div>

<style>
  .uploader {
    border: 2px dashed #ccc;
    padding: 2rem;
  }
  
  .uploader.dragging {
    border-color: #42b883;
    background: rgba(66, 184, 131, 0.1);
  }
</style>
```

## Reactivity

### Reactive Declarations
Use `$:` for computed values and side effects:

```svelte
<script lang="ts">
  let count = 0;
  
  // Computed value
  $: doubled = count * 2;
  
  // Reactive statement
  $: if (count > 10) {
    console.log('Count is high!');
  }
  
  // Reactive block
  $: {
    console.log(`Count: ${count}`);
    console.log(`Doubled: ${doubled}`);
  }
</script>
```

### Stores
Use stores for shared state:

```typescript
// stores.ts
import { writable, derived } from 'svelte/store';

export const count = writable(0);
export const doubled = derived(count, $count => $count * 2);

// In component
import { count } from './stores';

// Auto-subscribe with $
$: console.log($count);

// Or manually
count.subscribe(value => {
  console.log(value);
});
```

## Web Component Export

### Custom Element Configuration
```svelte
<svelte:options tag="svelte-uploader" />

<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  
  const dispatch = createEventDispatcher();
  
  function handleUpload(file: File) {
    // Dispatch custom event for parent
    dispatch('code-uploaded', {
      file,
      filename: file.name
    });
    
    // Also dispatch native custom event for cross-framework communication
    const event = new CustomEvent('code-uploaded', {
      detail: { file, filename: file.name },
      bubbles: true,
      composed: true
    });
    window.dispatchEvent(event);
  }
</script>
```

### Build Configuration
```javascript
// vite.config.js
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [
    svelte({
      compilerOptions: {
        customElement: true
      }
    })
  ],
  build: {
    lib: {
      entry: 'src/main.ts',
      formats: ['es']
    }
  }
});
```

## Template Syntax

### Conditionals
```svelte
{#if condition}
  <p>True</p>
{:else if otherCondition}
  <p>Other</p>
{:else}
  <p>False</p>
{/if}
```

### Loops
```svelte
{#each items as item, index (item.id)}
  <div>{index}: {item.name}</div>
{:else}
  <p>No items</p>
{/each}
```

### Await Blocks
```svelte
{#await promise}
  <p>Loading...</p>
{:then value}
  <p>Result: {value}</p>
{:catch error}
  <p>Error: {error.message}</p>
{/await}
```

## Events
- Use `on:event` for DOM events
- Use `createEventDispatcher` for component events
- Use event modifiers: `on:click|preventDefault|stopPropagation`

## Styling
- Styles are scoped by default
- Use `:global()` for global styles
- Use class directives: `class:active={isActive}`
- Use style directives: `style:color={textColor}`

## Transitions and Animations
```svelte
<script>
  import { fade, fly } from 'svelte/transition';
  import { flip } from 'svelte/animate';
</script>

{#each items as item (item.id)}
  <div 
    in:fly={{ y: 200, duration: 300 }}
    out:fade
    animate:flip={{ duration: 300 }}
  >
    {item.name}
  </div>
{/each}
```

## File Structure
```
src/
├── components/
│   └── Uploader.svelte
├── stores/
│   └── index.ts
├── types/
│   └── index.ts
└── main.ts
```

## Best Practices
- Keep components small and focused
- Use TypeScript for type safety
- Leverage reactive declarations for computed values
- Use stores for shared state
- Clean up subscriptions in `onDestroy`
- Use semantic HTML
- Keep styles scoped to components
