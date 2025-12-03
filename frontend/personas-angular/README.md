# Angular Personas Component

Angular 17 Web Component that displays persona cards for legendary programmers in Frankenstein's Séance.

## Features

- ✅ Built with Angular 17 standalone components
- ✅ Exported as Web Component using @angular/elements
- ✅ Animated appearance with fade-in glow effect
- ✅ Syntax highlighting for code examples
- ✅ Framework badge (Angular icon + "Angular" text)
- ✅ Responsive grid layout
- ✅ Loading and empty states
- ✅ Spooky laboratory theme

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

Open http://localhost:5173 to test the component in isolation.

## Build

```bash
npm run build
```

The built Web Component will be in `dist/angular-personas.js`.

## Testing Production Build

```bash
npm run test
```

This builds the component and starts a preview server. Open http://localhost:5174/test.html to test.

## Usage

### As Web Component

```html
<!-- Include the built script -->
<script type="module" src="./angular-personas.js"></script>

<!-- Use the component -->
<angular-personas 
  personas='[{"name":"Grace Hopper","era":"1960s","language":"COBOL","response":"..."}]'
  loading="false">
</angular-personas>
```

### Props

- `personas` (string | Persona[]): Array of persona objects (can be JSON string or array)
- `loading` (string | boolean): Loading state

### Persona Object Structure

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

## Integration with React Shell

```typescript
// In React component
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

function App() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  
  return (
    <angular-personas 
      personas={JSON.stringify(personas)}
      loading={isLoading.toString()}
    />
  );
}
```

## Testing

The component includes a test page (`index.html`) with controls to:
- Load sample personas
- Toggle loading state
- Clear personas
- Add individual personas

## Styling

The component uses:
- Spooky laboratory theme with green glow effects
- Animated fade-in with glow
- Gradient avatars for each persona
- Syntax-highlighted code examples
- Responsive grid layout

## Requirements Met

- ✅ Requirement 3: Legendary Programmer Personas
- ✅ Requirement 6: Haunted Laboratory UI (Microfrontend Components)
