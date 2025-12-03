# Integration Guide - Solid.js Results Panel

## Overview

This guide explains how to integrate the Solid.js Results Panel Web Component into the React shell application.

## Quick Start

### 1. Build the Component

```bash
cd frontend/results-solid
npm install
npm run build
```

This creates `dist/solid-results.js`.

### 2. Copy to React Shell

```bash
# Copy the built component to React shell's public directory
cp dist/solid-results.js ../shell-react/public/microfrontends/
```

Or reference it directly in your build process.

### 3. Import in React

```typescript
// In React App.tsx or main component
import { useEffect, useState } from 'react';

// Import the Web Component
import '/microfrontends/solid-results.js';

// Declare the custom element for TypeScript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'solid-results': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        synthesis?: string;
        recommendations?: string;
        loading?: string;
      };
    }
  }
}
```

### 4. Use in JSX

```typescript
function App() {
  const [synthesis, setSynthesis] = useState<Synthesis | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="app">
      <solid-results
        synthesis={synthesis ? JSON.stringify(synthesis) : undefined}
        recommendations={recommendations.length > 0 ? JSON.stringify(recommendations) : undefined}
        loading={isLoading.toString()}
      />
    </div>
  );
}
```

## Data Flow

### Synthesis Data Structure

```typescript
interface Synthesis {
  summary: string;
  commonThemes: string[];
  uniqueInsights: string[];
  codeExample?: string;
  finalVerdict: string;
}
```

### Recommendations Data Structure

```typescript
interface Recommendation {
  priority: number;
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
}
```

## Complete Integration Example

```typescript
import { useState, useEffect } from 'react';
import '/microfrontends/solid-results.js';

interface Synthesis {
  summary: string;
  commonThemes: string[];
  uniqueInsights: string[];
  codeExample?: string;
  finalVerdict: string;
}

interface Recommendation {
  priority: number;
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
}

function LaboratoryLayout() {
  const [synthesis, setSynthesis] = useState<Synthesis | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Simulate receiving analysis results
  useEffect(() => {
    // Listen for WebSocket messages or API responses
    const handleAnalysisComplete = (data: any) => {
      setSynthesis(data.synthesis);
      setRecommendations(data.recommendations);
      setIsAnalyzing(false);
    };

    // Your event listener setup here
    // window.addEventListener('analysis-complete', handleAnalysisComplete);

    return () => {
      // Cleanup
      // window.removeEventListener('analysis-complete', handleAnalysisComplete);
    };
  }, []);

  const handleCodeAnalysis = async (code: string) => {
    setIsAnalyzing(true);
    
    try {
      // Call your API
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });

      const data = await response.json();
      
      // Update state with results
      setSynthesis(data.synthesis);
      setRecommendations(data.recommendations);
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="laboratory-layout">
      {/* Other components */}
      
      <div className="results-section">
        <solid-results
          synthesis={synthesis ? JSON.stringify(synthesis) : undefined}
          recommendations={recommendations.length > 0 ? JSON.stringify(recommendations) : undefined}
          loading={isAnalyzing.toString()}
        />
      </div>
    </div>
  );
}

export default LaboratoryLayout;
```

## WebSocket Integration

```typescript
import { useEffect, useState } from 'react';

function useAnalysisResults() {
  const [synthesis, setSynthesis] = useState<Synthesis | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const ws = new WebSocket('wss://your-api.com/ws');

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      switch (data.type) {
        case 'synthesis':
          setSynthesis(data.payload);
          break;
        case 'recommendations':
          setRecommendations(data.payload);
          break;
        case 'complete':
          setIsLoading(false);
          break;
      }
    };

    return () => ws.close();
  }, []);

  return { synthesis, recommendations, isLoading };
}

function App() {
  const { synthesis, recommendations, isLoading } = useAnalysisResults();

  return (
    <solid-results
      synthesis={synthesis ? JSON.stringify(synthesis) : undefined}
      recommendations={recommendations.length > 0 ? JSON.stringify(recommendations) : undefined}
      loading={isLoading.toString()}
    />
  );
}
```

## State Management Integration

### With React Context

```typescript
import { createContext, useContext, useState } from 'react';

interface AppState {
  synthesis: Synthesis | null;
  recommendations: Recommendation[];
  isAnalyzing: boolean;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [synthesis, setSynthesis] = useState<Synthesis | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  return (
    <AppContext.Provider value={{ synthesis, recommendations, isAnalyzing }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppState must be used within AppProvider');
  return context;
}

// In component
function ResultsPanel() {
  const { synthesis, recommendations, isAnalyzing } = useAppState();

  return (
    <solid-results
      synthesis={synthesis ? JSON.stringify(synthesis) : undefined}
      recommendations={recommendations.length > 0 ? JSON.stringify(recommendations) : undefined}
      loading={isAnalyzing.toString()}
    />
  );
}
```

## Styling Integration

The component has built-in styles, but you can add wrapper styles:

```css
/* In your React component CSS */
.results-section {
  margin-top: 2rem;
  padding: 1rem;
}

solid-results {
  display: block;
  width: 100%;
}
```

## Error Handling

```typescript
function ResultsPanel() {
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return (
      <div className="error-state">
        <p>Failed to load results: {error}</p>
      </div>
    );
  }

  return (
    <solid-results
      synthesis={synthesis ? JSON.stringify(synthesis) : undefined}
      recommendations={recommendations.length > 0 ? JSON.stringify(recommendations) : undefined}
      loading={isLoading.toString()}
    />
  );
}
```

## Testing Integration

```typescript
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock the Web Component
beforeAll(() => {
  if (!customElements.get('solid-results')) {
    customElements.define('solid-results', class extends HTMLElement {
      connectedCallback() {
        this.innerHTML = '<div>Mock Results Panel</div>';
      }
    });
  }
});

test('renders results panel', () => {
  render(<solid-results />);
  expect(screen.getByText('Mock Results Panel')).toBeInTheDocument();
});
```

## Build Configuration

### Vite Configuration

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      external: [],
      output: {
        // Ensure Web Components are not externalized
      }
    }
  }
});
```

## Troubleshooting

### Component Not Rendering

1. Check if the script is loaded:
```javascript
console.log(customElements.get('solid-results'));
```

2. Verify the component is defined:
```javascript
customElements.whenDefined('solid-results').then(() => {
  console.log('solid-results is defined');
});
```

### Props Not Updating

Ensure you're using `JSON.stringify()` for object props:
```typescript
// ✅ Correct
<solid-results synthesis={JSON.stringify(synthesis)} />

// ❌ Wrong
<solid-results synthesis={synthesis} />
```

### TypeScript Errors

Add the custom element declaration:
```typescript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'solid-results': any;
    }
  }
}
```

## Performance Tips

1. **Memoize JSON strings** to avoid unnecessary re-renders:
```typescript
const synthesisJson = useMemo(
  () => synthesis ? JSON.stringify(synthesis) : undefined,
  [synthesis]
);
```

2. **Lazy load the component**:
```typescript
const loadResultsComponent = () => import('/microfrontends/solid-results.js');

useEffect(() => {
  loadResultsComponent();
}, []);
```

## Next Steps

1. Build the component: `npm run build`
2. Copy to React shell
3. Import in React app
4. Use in JSX with proper props
5. Test integration
6. Deploy together

## Support

For issues or questions, refer to:
- README.md - Component documentation
- TESTING.md - Testing guide
- Component source code in `src/`
