# Integration Guide: Vue Header in React Shell

## Overview

This Vue header component is built as a Web Component and can be seamlessly integrated into the React shell application.

## Integration Steps

### 1. Copy the Built Component

Copy the built component to the React shell's public directory or import it directly:

```bash
# Option A: Copy to React public directory
cp dist/vue-header.js ../shell-react/public/microfrontends/

# Option B: Import directly in React (recommended for development)
```

### 2. Import in React Application

In your React app's main component or layout:

```typescript
// src/App.tsx or src/components/LaboratoryLayout.tsx
import { useEffect } from 'react';

// Import the Web Component
import '../../header-vue/dist/vue-header.js';

// Declare the custom element for TypeScript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'vue-header': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        theme?: string;
      };
    }
  }
}

function App() {
  return (
    <div className="app">
      <vue-header theme="spooky" />
      {/* Rest of your app */}
    </div>
  );
}
```

### 3. Handle Events (if needed)

If you need to listen to events from the Vue header:

```typescript
useEffect(() => {
  const handleNavigation = (e: CustomEvent) => {
    console.log('Navigation event:', e.detail);
  };
  
  window.addEventListener('vue-header-navigate', handleNavigation as EventListener);
  
  return () => {
    window.removeEventListener('vue-header-navigate', handleNavigation as EventListener);
  };
}, []);
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| theme | string | "spooky" | Theme variant for the header |

## Features

- ✨ Spooky laboratory theme with gradient background
- 🕯️ Animated candles with realistic flickering
- 📝 Frankenstein's Séance branding
- 🔗 Navigation links
- ⚡ Vue.js framework badge
- 📱 Fully responsive design

## Styling

The component includes all its styles internally. No additional CSS imports are needed.

## Browser Support

- Chrome/Edge: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support (14+)
- Mobile browsers: ✅ Full support

## Development

To make changes to the component:

1. Edit `src/Header.ce.vue`
2. Run `npm run build`
3. The updated `dist/vue-header.js` will be ready for integration

## Testing

Open `test.html` in a browser to test the component in isolation:

```bash
# Start a local server
npx serve .

# Or use Python
python -m http.server 8000
```

Then navigate to `http://localhost:8000/test.html`
