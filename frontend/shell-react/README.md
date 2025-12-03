# Frankenstein's Séance - React Shell

This is the main React shell application that hosts all microfrontends for Frankenstein's Séance.

## Features

- **React 18** with TypeScript
- **Vite** for fast development and optimized builds
- **Context API** for global state management
- **WebSocket client** for real-time analysis updates
- **API client** for backend communication
- **Session management** using localStorage
- **Laboratory theme** with spooky animations

## Project Structure

```
src/
├── context/          # Global state management
│   └── AppContext.tsx
├── services/         # API and WebSocket clients
│   ├── api.ts
│   └── websocket.ts
├── types/            # TypeScript type definitions
│   └── index.ts
├── utils/            # Utility functions
│   └── session.ts
├── App.tsx           # Main application component
├── App.css           # Application styles
├── main.tsx          # Entry point
└── index.css         # Global styles
```

## Getting Started

### Install Dependencies

```bash
npm install
```

### Development

```bash
npm run dev
```

The application will start on `http://localhost:3000`.

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
VITE_API_URL=http://localhost:4000/api
VITE_WS_URL=ws://localhost:4000/ws
```

## Integration with Microfrontends

✅ **INTEGRATED** - This React shell now hosts Web Components from four different frameworks:

- **Vue 3** - Header component (`vue-header`)
- **Svelte 4** - Code uploader component (`svelte-uploader`)
- **Angular 17** - Persona cards component (`angular-personas`)
- **Solid.js** - Results panel component (`solid-results`)

### Event Flow

1. User uploads code via `svelte-uploader` → fires `code-uploaded` event with `{ file, filename, language, code }`
2. User selects sample via `svelte-uploader` → fires `sample-selected` event with `{ sampleId, filename, language, code }`
3. React shell receives event → calls `useAnalysis.startAnalysis()` or `useAnalysis.startSampleAnalysis()`
4. API client sends request to backend → receives `analysisId` and `websocketUrl`
5. WebSocket connects → receives real-time persona responses
6. Persona responses displayed in `angular-personas` component
7. Final synthesis displayed in `solid-results` component

### Building All Components

Use the provided script to build all microfrontends and the React shell:

```bash
./build-with-components.sh
```

Or build manually:

```bash
# Build each microfrontend
npm run build --prefix frontend/header-vue
npm run build --prefix frontend/uploader-svelte
npm run build --prefix frontend/personas-angular
npm run build --prefix frontend/results-solid

# Copy to React shell
cp frontend/header-vue/dist/vue-header.js public/microfrontends/
cp frontend/uploader-svelte/dist/svelte-uploader.js public/microfrontends/
cp frontend/personas-angular/dist/angular-personas.js public/microfrontends/
cp frontend/results-solid/dist/solid-results.js public/microfrontends/

# Build React shell
npm run build
```

### Testing Integration

1. **Standalone Test Page**: Open `test-integration.html` to test components in isolation
2. **Full Application**: Run `npm run dev` to test the complete integration

See [INTEGRATION.md](./INTEGRATION.md) for detailed integration documentation.

## State Management

The application uses React Context API for global state:

- `sessionId` - User session identifier
- `currentAnalysis` - Current analysis being processed
- `personaResponses` - Array of persona responses
- `synthesis` - Final synthesis result
- `isAnalyzing` - Loading state
- `error` - Error messages
- `history` - Analysis history
- `samples` - Sample code templates

## WebSocket Communication

The WebSocket client handles real-time updates:

- Connects when analysis starts
- Receives persona responses as they complete
- Receives synthesis when ready
- Handles reconnection automatically
- Disconnects on completion or error

## API Client

The API client provides methods for:

- `analyze()` - Submit code for analysis
- `getHistory()` - Fetch user's analysis history
- `getAnalysis()` - Get specific analysis
- `clearHistory()` - Clear user's history
- `getSamples()` - Get sample code templates (currently returns empty array - backend endpoint pending implementation)
- `uploadFile()` - Upload code files to S3

**Note**: Sample codes are currently loaded from the local `sample-codes/metadata.json` file instead of the API endpoint.

## Analysis Hook

The `useAnalysis` hook provides a clean interface for triggering code analysis:

```typescript
const { startAnalysis, startSampleAnalysis } = useAnalysis();

// Analyze uploaded code
await startAnalysis(code, filename, language);

// Analyze sample code (sampleId can be string or number)
await startSampleAnalysis(sampleId, filename, language);
```

The hook handles:
- API communication
- WebSocket connection setup
- State management via AppContext
- Error handling
- Type conversion (e.g., sample IDs are automatically converted to strings for API compatibility)

## Session Management

Sessions are managed using localStorage:

- Generates unique session ID on first visit
- Persists across page refreshes
- Used for tracking user's analyses
- Can be cleared to start fresh

## Styling

The application uses a spooky laboratory theme with:

- Dark color palette
- Animated fog effects
- Flickering candles
- Glowing text effects
- Smooth transitions
- Responsive design
- Accessibility support

## Requirements Covered

This implementation covers the following requirements:

- **Requirement 1**: Code upload and analysis (✅ API integration complete)
- **Requirement 6**: Haunted Laboratory UI (✅ theme and styling complete)
- **Requirement 7**: Real-time updates (✅ WebSocket client complete)
- **Requirement 8**: Code history and sessions (✅ session management complete)

## Backend Integration Status

✅ **INTEGRATED** - The React shell is now fully integrated with the backend API:

- API client configured and active
- Analysis hook implemented for clean API calls
- WebSocket connection for real-time updates
- File upload to S3 via upload handler
- Sample code selection and analysis
- Error handling and loading states
