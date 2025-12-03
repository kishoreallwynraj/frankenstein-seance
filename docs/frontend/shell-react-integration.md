# Microfrontend Integration Guide

## Overview

This React shell application integrates Web Components from four different frameworks:
- **Vue 3** - Header component
- **Svelte 4** - Code uploader component
- **Angular 17** - Persona cards component
- **Solid.js** - Results panel component

## Architecture

### Component Loading

Web Components are loaded dynamically using the `useWebComponents` hook:

```typescript
const { componentsState, hasErrors, errors } = useWebComponents();
```

This hook:
1. Loads each Web Component script from `/public/microfrontends/`
2. Waits for custom elements to be defined
3. Tracks loading state and errors for each component
4. Provides sequential loading for better visual effect

### Component Communication

#### Parent → Child (Props)

Props are passed to Web Components as string attributes:

```tsx
<svelte-uploader 
  samples={JSON.stringify(sampleCodesData.samples)}
/>

<angular-personas 
  personas={JSON.stringify(personaResponses)}
  loading={isAnalyzing.toString()}
/>

<solid-results 
  synthesis={JSON.stringify(synthesis)}
  recommendations={JSON.stringify(synthesis.recommendations)}
/>
```

**Important**: All complex data must be JSON stringified before passing to Web Components.

#### Child → Parent (Events)

Web Components dispatch custom events that bubble up to the window:

```typescript
// In Svelte component
const event = new CustomEvent('code-uploaded', {
  detail: { code, filename, language },
  bubbles: true,
  composed: true
});
window.dispatchEvent(event);

// In React shell
useEffect(() => {
  const handleCodeUpload = async (e: Event) => {
    const customEvent = e as CustomEvent;
    const { filename, language } = customEvent.detail;
    // Handle the event
  };
  
  window.addEventListener('code-uploaded', handleCodeUpload);
  return () => window.removeEventListener('code-uploaded', handleCodeUpload);
}, []);
```

### Supported Events

| Event Name | Source | Detail |
|------------|--------|--------|
| `code-uploaded` | Svelte Uploader | `{ code, filename, language }` |
| `sample-selected` | Svelte Uploader | `{ sampleId, code, filename, language }` |
| `persona-clicked` | Angular Personas | `{ persona }` |

## File Structure

```
frontend/shell-react/
├── public/
│   └── microfrontends/          # Web Component bundles
│       ├── vue-header.js
│       ├── svelte-uploader.js
│       ├── angular-personas.js
│       └── solid-results.js
├── src/
│   ├── hooks/
│   │   └── useWebComponents.ts  # Component loading logic
│   ├── types/
│   │   ├── index.ts             # Type definitions
│   │   └── custom-elements.d.ts # Custom event types
│   ├── App.tsx                  # Main integration
│   └── App.css                  # Component styles
└── test-integration.html        # Standalone test page
```

## Building Web Components

Each microfrontend must be built before integration:

```bash
# Build all components
npm run build --prefix frontend/header-vue
npm run build --prefix frontend/uploader-svelte
npm run build --prefix frontend/personas-angular
npm run build --prefix frontend/results-solid

# Copy to React shell (done automatically in integration)
cp frontend/*/dist/*.js frontend/shell-react/public/microfrontends/
```

## Testing

### Integration Test Page

Open `test-integration.html` in a browser to test:
1. Component loading
2. Prop passing
3. Event communication

```bash
# Serve the test page
npm run preview --prefix frontend/shell-react
# Then open http://localhost:4173/test-integration.html
```

### Development Mode

```bash
npm run dev --prefix frontend/shell-react
```

The dev server will serve Web Components from `/public/microfrontends/`.

## Error Handling

### Component Load Failures

The app gracefully handles component load failures:

```tsx
{hasErrors && (
  <div className="error-banner">
    Failed to load: {errors.map(e => e.component).join(', ')}
  </div>
)}
```

### Fallback UI

If a component fails to load, a placeholder is shown:

```tsx
{componentsState['svelte-uploader'].loaded ? (
  <svelte-uploader samples={...} />
) : (
  <div className="placeholder-uploader">
    Loading file uploader component...
  </div>
)}
```

## TypeScript Support

Custom elements are typed in `src/types/index.ts`:

```typescript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'vue-header': React.DetailedHTMLProps<...> & {
        theme?: string;
      };
      'svelte-uploader': React.DetailedHTMLProps<...> & {
        samples?: string;
      };
      // ... other components
    }
  }
}
```

## Styling

### Component Styles

Each Web Component has its own scoped styles. The React shell provides:
- Layout and spacing
- Animation for component appearance
- Theme variables (CSS custom properties)

### CSS Variables

Components can access theme variables:

```css
:root {
  --primary-color: #ff6b35;
  --background-dark: #1a1a1a;
  --text-light: #ffffff;
}
```

## Performance

### Sequential Loading

Components load sequentially with a 100ms delay between each for a better visual effect:

```typescript
for (const [name, src] of components) {
  await loadComponent(name, src);
  await new Promise(resolve => setTimeout(resolve, 100));
}
```

### Lazy Loading

Components are only loaded when the app mounts, not on every render.

### Bundle Size

| Component | Size |
|-----------|------|
| vue-header | ~50KB |
| svelte-uploader | ~30KB |
| angular-personas | ~150KB |
| solid-results | ~40KB |
| **Total** | **~270KB** |

## Troubleshooting

### Component Not Appearing

1. Check browser console for errors
2. Verify component script loaded: `customElements.get('component-name')`
3. Check component state: `componentsState['component-name']`

### Events Not Working

1. Ensure events use `bubbles: true` and `composed: true`
2. Check event listeners are attached to `window`
3. Verify event detail structure matches expected format

### Props Not Updating

1. Ensure props are JSON stringified
2. Check component implements attribute change detection
3. Verify prop names match component expectations

## Best Practices

1. **Always stringify complex props**: `JSON.stringify(data)`
2. **Use window for events**: Ensures cross-shadow-DOM communication
3. **Handle loading states**: Show placeholders while components load
4. **Type custom elements**: Add TypeScript declarations
5. **Test in isolation**: Use test-integration.html before full integration
6. **Version control builds**: Commit built Web Components for reproducibility

## Future Improvements

- [ ] Add component lazy loading based on viewport
- [ ] Implement component preloading
- [ ] Add service worker for offline support
- [ ] Optimize bundle sizes with tree shaking
- [ ] Add component hot reloading in dev mode
