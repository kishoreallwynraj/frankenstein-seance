# Vue 3 Composition API Conventions

## Project Setup
- Use Vue 3 with Composition API
- Use TypeScript with `<script setup lang="ts">`
- Use Vite for build tooling

## Component Structure

### Script Setup Pattern
Always use `<script setup>` for cleaner, more concise code:

```vue
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';

interface Props {
  theme: string;
  title?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: 'Default Title'
});

const emit = defineEmits<{
  navigate: [path: string];
  close: [];
}>();

const isOpen = ref(false);
const computedValue = computed(() => props.theme.toUpperCase());

onMounted(() => {
  console.log('Component mounted');
});

function handleClick() {
  emit('navigate', '/home');
}
</script>

<template>
  <div :class="theme">
    <h1>{{ title }}</h1>
    <button @click="handleClick">Navigate</button>
  </div>
</template>

<style scoped>
/* Component styles */
</style>
```

## Reactivity
- Use `ref()` for primitive values
- Use `reactive()` for objects (but prefer `ref()` for consistency)
- Use `computed()` for derived state
- Use `watch()` or `watchEffect()` for side effects

```typescript
const count = ref(0);
const doubled = computed(() => count.value * 2);

watch(count, (newVal, oldVal) => {
  console.log(`Count changed from ${oldVal} to ${newVal}`);
});
```

## Composables
Extract reusable logic into composables:

```typescript
// composables/useWebSocket.ts
export function useWebSocket(url: string) {
  const isConnected = ref(false);
  const messages = ref<string[]>([]);
  
  const connect = () => {
    // WebSocket logic
  };
  
  const disconnect = () => {
    // Cleanup
  };
  
  onUnmounted(() => {
    disconnect();
  });
  
  return {
    isConnected,
    messages,
    connect,
    disconnect
  };
}
```

## Web Component Export
When building as a Web Component:

```typescript
// main.ts
import { defineCustomElement } from 'vue';
import Header from './Header.ce.vue';

const HeaderElement = defineCustomElement(Header);
customElements.define('vue-header', HeaderElement);
```

```vue
<!-- Header.ce.vue -->
<script setup lang="ts">
// Component logic
</script>

<template>
  <header class="vue-header">
    <!-- Header content -->
  </header>
</template>

<style>
/* Use regular styles, not scoped, for Web Components */
.vue-header {
  /* styles */
}
</style>
```

## Props and Events
- Define props with TypeScript interfaces
- Use `defineEmits` for type-safe events
- Validate props when necessary

## Lifecycle Hooks
- `onMounted` - after component is mounted
- `onUpdated` - after reactive state changes
- `onUnmounted` - cleanup before unmount
- `onBeforeMount`, `onBeforeUpdate`, `onBeforeUnmount` - before lifecycle events

## Template Syntax
- Use `v-if` for conditional rendering
- Use `v-for` with `:key` for lists
- Use `v-model` for two-way binding
- Use `@` shorthand for event listeners
- Use `:` shorthand for prop binding

## Styling
- Use `<style scoped>` for component-scoped styles
- Use CSS variables for theming
- For Web Components, use regular `<style>` without scoped

## File Structure
```
src/
├── components/
│   ├── Header.vue
│   └── Header.ce.vue  (Web Component version)
├── composables/
│   └── useWebSocket.ts
├── types/
│   └── index.ts
└── main.ts
```
