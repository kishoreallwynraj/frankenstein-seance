# Integration Guide

## Integrating Svelte Uploader into React Shell

### Step 1: Copy Build Output

Copy the built Web Component to the React shell:

```bash
cp frontend/uploader-svelte/dist/svelte-uploader.js frontend/shell-react/public/
```

### Step 2: Update React Types

Add type declarations in your React app:

```typescript
// src/types/custom-elements.d.ts
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'svelte-uploader': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        samples?: string;
        maxSize?: number;
      };
    }
  }
}

export {};
```

### Step 3: Import in React Component

```tsx
import { useEffect, useState } from 'react';

// Import the Web Component
import '/svelte-uploader.js';

interface FileUploadEvent {
  file: File;
  filename: string;
  language: string;
  code: string;
}

interface SampleSelectedEvent {
  sample: {
    id: string;
    title: string;
    description: string;
    language: string;
    issueType: string;
    code: string;
  };
  language: string;
  code: string;
}

function App() {
  const [sampleCodes, setSampleCodes] = useState([]);

  useEffect(() => {
    // Load sample codes from API or static data
    fetch('/api/samples')
      .then(res => res.json())
      .then(data => setSampleCodes(data));

    // Listen for file upload events
    const handleCodeUpload = (e: CustomEvent<FileUploadEvent>) => {
      console.log('Code uploaded:', e.detail);
      // Handle the uploaded code
      analyzeCode(e.detail.code, e.detail.language);
    };

    // Listen for sample selection events
    const handleSampleSelect = (e: CustomEvent<SampleSelectedEvent>) => {
      console.log('Sample selected:', e.detail);
      // Handle the selected sample
      analyzeCode(e.detail.code, e.detail.language);
    };

    window.addEventListener('code-uploaded', handleCodeUpload as EventListener);
    window.addEventListener('sample-selected', handleSampleSelect as EventListener);

    return () => {
      window.removeEventListener('code-uploaded', handleCodeUpload as EventListener);
      window.removeEventListener('sample-selected', handleSampleSelect as EventListener);
    };
  }, []);

  return (
    <div className="app">
      <svelte-uploader 
        samples={JSON.stringify(sampleCodes)}
      />
    </div>
  );
}
```

### Step 4: Handle Events

Create a custom hook for cleaner event handling:

```tsx
// hooks/useCodeUploader.ts
import { useEffect, useCallback } from 'react';

interface UseCodeUploaderProps {
  onCodeUpload: (code: string, language: string, filename: string) => void;
  onSampleSelect: (code: string, language: string, sampleId: string) => void;
}

export function useCodeUploader({ onCodeUpload, onSampleSelect }: UseCodeUploaderProps) {
  useEffect(() => {
    const handleCodeUpload = (e: CustomEvent) => {
      const { code, language, filename } = e.detail;
      onCodeUpload(code, language, filename);
    };

    const handleSampleSelect = (e: CustomEvent) => {
      const { code, language, sample } = e.detail;
      onSampleSelect(code, language, sample.id);
    };

    window.addEventListener('code-uploaded', handleCodeUpload as EventListener);
    window.addEventListener('sample-selected', handleSampleSelect as EventListener);

    return () => {
      window.removeEventListener('code-uploaded', handleCodeUpload as EventListener);
      window.removeEventListener('sample-selected', handleSampleSelect as EventListener);
    };
  }, [onCodeUpload, onSampleSelect]);
}
```

### Step 5: Use in Your App

```tsx
function LaboratoryLayout() {
  const [analysisState, setAnalysisState] = useState({
    code: '',
    language: '',
    isAnalyzing: false
  });

  const handleCodeUpload = useCallback((code: string, language: string, filename: string) => {
    setAnalysisState({
      code,
      language,
      isAnalyzing: true
    });
    
    // Trigger analysis
    analyzeCode(code, language);
  }, []);

  const handleSampleSelect = useCallback((code: string, language: string, sampleId: string) => {
    setAnalysisState({
      code,
      language,
      isAnalyzing: true
    });
    
    // Trigger analysis
    analyzeCode(code, language);
  }, []);

  useCodeUploader({ onCodeUpload, onSampleSelect });

  return (
    <div className="laboratory-layout">
      <svelte-uploader samples={JSON.stringify(sampleCodes)} />
      
      {analysisState.isAnalyzing && (
        <LoadingState message="Channeling the spirits..." />
      )}
    </div>
  );
}
```

## Testing the Integration

1. Build the Svelte component:
   ```bash
   cd frontend/uploader-svelte
   npm run build
   ```

2. Copy to React public folder:
   ```bash
   cp dist/svelte-uploader.js ../shell-react/public/
   ```

3. Start React dev server:
   ```bash
   cd ../shell-react
   npm run dev
   ```

4. Open browser and test:
   - Upload a code file
   - Select a sample code
   - Check browser console for events
   - Verify the component renders correctly

## Troubleshooting

### Component Not Rendering
- Ensure the script is loaded before using the component
- Check browser console for errors
- Verify the Web Component is registered: `console.log(customElements.get('svelte-uploader'))`

### Events Not Firing
- Check event listener is attached to `window`, not the element
- Verify event names match exactly: `code-uploaded`, `sample-selected`
- Use browser DevTools to monitor custom events

### Styling Issues
- Web Components use Shadow DOM, so global styles won't apply
- All styles are encapsulated in the component
- Use CSS custom properties for theming if needed

### TypeScript Errors
- Ensure custom element types are declared
- Import the type declaration file
- Restart TypeScript server if needed
