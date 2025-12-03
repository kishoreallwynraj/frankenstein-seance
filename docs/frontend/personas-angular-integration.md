# Integration Guide - Angular Personas Component

## Overview

This document explains how to integrate the Angular Personas Web Component into the React shell application.

## Build Output

After running `npm run build`, you'll find:
- `dist/angular-personas.js` - The Web Component bundle

## Integration Steps

### 1. Copy Build Output

Copy the built file to your React shell's public directory or import it directly:

```bash
cp dist/angular-personas.js ../shell-react/public/
```

### 2. Declare Custom Element in React

In your React TypeScript files, declare the custom element:

```typescript
// src/types/custom-elements.d.ts
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'angular-personas': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        personas?: string;
        loading?: string;
      };
    }
  }
}

export {};
```

### 3. Import in React Shell

```typescript
// In your main App.tsx or index.html
import './angular-personas.js';
// or
<script type="module" src="/angular-personas.js"></script>
```

### 4. Use in React Components

```typescript
import { useState, useEffect } from 'react';
import { Persona } from './types';

function App() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  return (
    <div className="app">
      <angular-personas 
        personas={JSON.stringify(personas)}
        loading={isLoading.toString()}
      />
    </div>
  );
}
```

## Props Interface

### personas
- **Type**: `string | Persona[]`
- **Description**: Array of persona objects (automatically parsed if string)
- **Format**: JSON string or array

```typescript
interface Persona {
  name: string;
  era: string;
  language: string;
  response: string;
  codeExample?: string;
  avatar?: string;
}
```

### loading
- **Type**: `string | boolean`
- **Description**: Loading state indicator
- **Values**: `"true"`, `"false"`, `true`, `false`

## Example Usage

### Basic Usage

```html
<angular-personas 
  personas='[{"name":"Grace Hopper","era":"1960s","language":"COBOL","response":"..."}]'
  loading="false">
</angular-personas>
```

### Dynamic Updates

```typescript
function AnalysisView() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Fetch personas from API
    fetchPersonas().then(data => {
      setPersonas(data);
      setLoading(false);
    });
  }, []);
  
  return (
    <angular-personas 
      personas={JSON.stringify(personas)}
      loading={loading.toString()}
    />
  );
}
```

### With WebSocket Updates

```typescript
function LiveAnalysis() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  
  useEffect(() => {
    const ws = new WebSocket('ws://api.example.com/analysis');
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'persona_response') {
        setPersonas(prev => [...prev, data.persona]);
      }
    };
    
    return () => ws.close();
  }, []);
  
  return (
    <angular-personas 
      personas={JSON.stringify(personas)}
      loading="false"
    />
  );
}
```

## Styling

The component comes with built-in spooky laboratory theme styling. It will adapt to its container's width and uses a responsive grid layout.

### Custom Styling

You can override styles using CSS:

```css
angular-personas {
  display: block;
  max-width: 1200px;
  margin: 0 auto;
}

/* Target shadow DOM (limited support) */
angular-personas::part(card) {
  /* Custom styles */
}
```

## Events

Currently, the component doesn't emit custom events, but this can be added if needed:

```typescript
// Future enhancement
useEffect(() => {
  const handler = (e: CustomEvent) => {
    console.log('Persona clicked:', e.detail);
  };
  
  window.addEventListener('persona-clicked', handler as EventListener);
  return () => window.removeEventListener('persona-clicked', handler as EventListener);
}, []);
```

## Troubleshooting

### Component Not Rendering

1. Check if the script is loaded:
```javascript
console.log(customElements.get('angular-personas'));
```

2. Verify props are strings:
```typescript
// ✓ Correct
<angular-personas personas={JSON.stringify(data)} loading="true" />

// ✗ Incorrect
<angular-personas personas={data} loading={true} />
```

### Styling Issues

The component uses Shadow DOM, which isolates styles. Global styles won't affect the component's internals.

### Performance

For large numbers of personas (>10), consider:
- Pagination
- Virtual scrolling
- Lazy loading

## Browser Support

- Chrome/Edge: ✓ Full support
- Firefox: ✓ Full support
- Safari: ✓ Full support (14+)
- IE11: ✗ Not supported (requires polyfills)

## Next Steps

1. Test the component in isolation using `test.html`
2. Integrate into React shell
3. Connect to WebSocket for real-time updates
4. Add error handling for failed persona loads
