# Solid.js Conventions

## Project Setup
- Use Solid.js with TypeScript
- Use Vite for build tooling
- Use `solid-element` for Web Component export

## Component Structure

### Basic Component Pattern
```typescript
import { createSignal, createEffect, onCleanup, For, Show } from 'solid-js';

interface ResultsPanelProps {
  synthesis: Synthesis;
  recommendations: Recommendation[];
}

export function ResultsPanel(props: ResultsPanelProps) {
  const [isExpanded, setIsExpanded] = createSignal(false);
  
  // Effects
  createEffect(() => {
    console.log('Synthesis updated:', props.synthesis);
  });
  
  // Cleanup
  onCleanup(() => {
    console.log('Component cleanup');
  });
  
  return (
    <div class="results-panel">
      <h2>The Final Verdict</h2>
      <p>{props.synthesis.summary}</p>
      
      <Show when={props.recommendations.length > 0}>
        <ul>
          <For each={props.recommendations}>
            {(rec) => <li>{rec.text}</li>}
          </For>
        </ul>
      </Show>
    </div>
  );
}
```

## Reactivity

### Signals
Solid's core primitive for reactive state:

```typescript
import { createSignal } from 'solid-js';

const [count, setCount] = createSignal(0);
const [user, setUser] = createSignal({ name: 'John', age: 30 });

// Read signal
console.log(count());

// Update signal
setCount(count() + 1);

// Update object signal
setUser({ ...user(), age: 31 });
```

### Derived State
```typescript
import { createMemo } from 'solid-js';

const [count, setCount] = createSignal(0);
const doubled = createMemo(() => count() * 2);

console.log(doubled()); // Memoized computation
```

### Effects
```typescript
import { createEffect } from 'solid-js';

createEffect(() => {
  console.log('Count changed:', count());
});
```

## Web Component Export

### Using solid-element
```typescript
// results-panel.tsx
import { customElement } from 'solid-element';
import { createSignal, For } from 'solid-js';

interface Props {
  synthesis: string;
  recommendations: string;
}

customElement('solid-results', (props: Props) => {
  const [synthesis, setSynthesis] = createSignal(
    props.synthesis ? JSON.parse(props.synthesis) : null
  );
  
  const [recommendations, setRecommendations] = createSignal(
    props.recommendations ? JSON.parse(props.recommendations) : []
  );
  
  return (
    <div class="results-container">
      <div class="microfrontend-badge solid">
        <span class="framework-icon">💠</span>
        <span class="framework-name">Solid.js</span>
      </div>
      
      <h2>The Final Verdict</h2>
      <p class="summary">{synthesis()?.summary}</p>
      
      <h3>Recommendations</h3>
      <ul>
        <For each={recommendations()}>
          {(rec) => <li>{rec}</li>}
        </For>
      </ul>
    </div>
  );
});
```

## Control Flow

### Show (Conditional)
```typescript
import { Show } from 'solid-js';

<Show when={isLoggedIn()} fallback={<Login />}>
  <Dashboard />
</Show>
```

### For (Lists)
```typescript
import { For } from 'solid-js';

<For each={items()}>
  {(item, index) => (
    <div>{index()}: {item.name}</div>
  )}
</For>
```

### Switch/Match
```typescript
import { Switch, Match } from 'solid-js';

<Switch fallback={<div>Not Found</div>}>
  <Match when={state() === 'loading'}>
    <Spinner />
  </Match>
  <Match when={state() === 'error'}>
    <Error />
  </Match>
  <Match when={state() === 'success'}>
    <Content />
  </Match>
</Switch>
```

### Index (Keyed Lists)
```typescript
import { Index } from 'solid-js';

// Use Index when items are primitives or order matters
<Index each={items()}>
  {(item, index) => (
    <div>{index}: {item()}</div>
  )}
</Index>
```

## Stores
For complex state management:

```typescript
import { createStore } from 'solid-js/store';

const [state, setState] = createStore({
  user: { name: 'John', age: 30 },
  todos: []
});

// Update nested properties
setState('user', 'age', 31);
setState('todos', todos => [...todos, newTodo]);
```

## Resources
For async data fetching:

```typescript
import { createResource } from 'solid-js';

const [data, { mutate, refetch }] = createResource(fetchData);

// data() - the fetched data
// data.loading - loading state
// data.error - error state
```

## Lifecycle
```typescript
import { onMount, onCleanup } from 'solid-js';

onMount(() => {
  console.log('Component mounted');
});

onCleanup(() => {
  console.log('Component cleanup');
});
```

## Styling
```typescript
// Inline styles
<div style={{ color: 'red', 'font-size': '16px' }}>Text</div>

// CSS Modules
import styles from './Component.module.css';
<div class={styles.container}>Content</div>

// Dynamic classes
<div class={isActive() ? 'active' : ''}>Content</div>
<div classList={{ active: isActive(), disabled: isDisabled() }}>Content</div>
```

## File Structure
```
src/
├── components/
│   └── ResultsPanel.tsx
├── stores/
│   └── index.ts
├── types/
│   └── index.ts
└── main.ts
```

## Best Practices
- Use signals for reactive state
- Use memos for derived state
- Use stores for complex nested state
- Leverage fine-grained reactivity
- Avoid unnecessary wrapping in effects
- Use Show/For/Switch for control flow
- Keep components pure and focused
