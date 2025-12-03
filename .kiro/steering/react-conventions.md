# React 18 + TypeScript Conventions

## Project Setup
- Use Vite as the build tool for fast development and optimized production builds
- Use TypeScript strict mode for type safety
- Use React 18 with concurrent features

## Component Patterns

### Functional Components
Always use functional components with TypeScript:

```typescript
interface ComponentProps {
  title: string;
  onAction: (id: string) => void;
  isLoading?: boolean;
}

export function Component({ title, onAction, isLoading = false }: ComponentProps) {
  return <div>{title}</div>;
}
```

### Hooks Usage
- Use `useState` for local component state
- Use `useEffect` for side effects with proper cleanup
- Use `useCallback` for memoized callbacks passed to child components
- Use `useMemo` for expensive computations
- Create custom hooks for reusable logic

```typescript
function useAnalysis(code: string) {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    // Cleanup function
    return () => {
      // Cancel requests, clear timers
    };
  }, [code]);
  
  return { result, isLoading };
}
```

## State Management
- Use React Context for global state that doesn't change frequently
- Use Zustand for complex state management if needed
- Keep state as local as possible

```typescript
interface AppState {
  sessionId: string;
  analyses: Analysis[];
}

const AppContext = createContext<AppState | null>(null);

export function useAppState() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppState must be used within AppProvider');
  return context;
}
```

## Web Components Integration
When integrating Web Components from other frameworks:

```typescript
// Declare custom elements
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'vue-header': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        theme?: string;
      };
      'svelte-uploader': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        samples?: string;
      };
    }
  }
}

// Use in components
function App() {
  useEffect(() => {
    // Listen for custom events from Web Components
    const handler = (e: CustomEvent) => {
      console.log(e.detail);
    };
    window.addEventListener('code-uploaded', handler as EventListener);
    return () => window.removeEventListener('code-uploaded', handler as EventListener);
  }, []);
  
  return <vue-header theme="spooky" />;
}
```

## Error Boundaries
Always wrap components that might fail:

```typescript
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <div>Something went wrong</div>;
    }
    return this.props.children;
  }
}
```

## Styling
- Use CSS Modules or styled-components for component-scoped styles
- Use CSS variables for theming
- Keep styles co-located with components

## Performance
- Use `React.memo` for expensive components that receive the same props
- Use `lazy` and `Suspense` for code splitting
- Avoid inline function definitions in JSX when passing to child components

## File Structure
```
src/
├── components/
│   ├── LaboratoryUI/
│   │   ├── LaboratoryUI.tsx
│   │   ├── LaboratoryUI.module.css
│   │   └── index.ts
├── hooks/
│   └── useAnalysis.ts
├── services/
│   ├── api.ts
│   └── websocket.ts
├── types/
│   └── index.ts
└── App.tsx
```
