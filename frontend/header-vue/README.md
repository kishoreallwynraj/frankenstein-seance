# Vue Header Component

A spooky header component built with Vue 3 and exported as a Web Component for the Frankenstein's Séance application.

## Features

- Built with Vue 3 Composition API
- Exported as a Web Component using `defineCustomElement`
- Spooky candle animations with flickering effects
- Framework badge showing "Vue.js"
- Responsive design
- Haunted laboratory theme

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## Usage

### As Web Component

```html
<!-- Include the built component -->
<script type="module" src="./dist/vue-header.js"></script>

<!-- Use the component -->
<vue-header theme="spooky"></vue-header>
```

### Props

- `theme` (optional): Theme variant, default is "spooky"

## Testing

### Option 1: Development Server (Recommended)

```bash
npm run dev
```

Then navigate to `http://localhost:5173` to see the component.

### Option 2: Test the Built Web Component

After building, you need to serve the files with an HTTP server (ES modules don't work with file:// URLs):

```bash
# Using the provided script
./serve-test.sh

# Or manually with Python
python3 -m http.server 8080

# Or with Node.js
npx serve .
```

Then open:
- `http://localhost:8080/test.html` - Web Component test
- `http://localhost:8080/test-inline.html` - Inline Vue test (works without build)
- `http://localhost:8080/test-simple.html` - Debug test with console output

**Important**: Do NOT open test.html directly as a file (file://). ES modules require an HTTP server.

## Build Output

The build process creates:
- `dist/vue-header.js` - ES module bundle
- `dist/style.css` - Component styles (inlined in the component)

## Integration with React Shell

The component is designed to be imported into the React shell application:

```typescript
// In React app
import './microfrontends/vue-header.js';

function App() {
  return <vue-header theme="spooky" />;
}
```
