# Svelte Code Uploader Component

A Svelte 4 Web Component for uploading code files or selecting sample code for analysis.

## Features

- 🔥 Built with Svelte 4 and TypeScript
- 📤 Drag-and-drop file upload
- 📁 File browser support
- ✅ File validation (type and size)
- 🔍 Automatic language detection
- 📋 Sample code selection
- 🎨 Spooky laboratory theme
- 🔧 Exported as Web Component for cross-framework use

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
<script type="module" src="./dist/svelte-uploader.js"></script>

<svelte-uploader id="uploader"></svelte-uploader>

<script>
  const uploader = document.getElementById('uploader');
  
  // Set sample codes
  const samples = [
    {
      id: 'example-1',
      title: 'Memory Leak',
      description: 'Python code with unclosed file',
      language: 'python',
      issueType: 'memory_leak',
      code: 'def read(): f = open("file.txt"); return f.read()'
    }
  ];
  
  uploader.setAttribute('samples', JSON.stringify(samples));
  
  // Listen for events
  window.addEventListener('code-uploaded', (e) => {
    console.log('File uploaded:', e.detail);
    // e.detail = { file, filename, language, code }
  });
  
  window.addEventListener('sample-selected', (e) => {
    console.log('Sample selected:', e.detail);
    // e.detail = { sampleId, filename, language, code }
  });
</script>
```

### In React

```tsx
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'svelte-uploader': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        samples?: string;
      };
    }
  }
}

function App() {
  useEffect(() => {
    const handleCodeUpload = (e: CustomEvent) => {
      console.log('Code uploaded:', e.detail);
      // e.detail = { file, filename, language, code }
    };
    
    const handleSampleSelect = (e: CustomEvent) => {
      console.log('Sample selected:', e.detail);
      // e.detail = { sampleId, filename, language, code }
    };
    
    window.addEventListener('code-uploaded', handleCodeUpload as EventListener);
    window.addEventListener('sample-selected', handleSampleSelect as EventListener);
    
    return () => {
      window.removeEventListener('code-uploaded', handleCodeUpload as EventListener);
      window.removeEventListener('sample-selected', handleSampleSelect as EventListener);
    };
  }, []);

  return <svelte-uploader samples={JSON.stringify(sampleCodes)} />;
}
```

## Events

### code-uploaded
Dispatched when a file is uploaded.

```typescript
interface FileUploadEvent {
  file: File;
  filename: string;
  language: string;
  code: string;
}
```

### sample-selected
Dispatched when a sample code is selected.

```typescript
interface SampleSelectedEvent {
  sampleId: string;
  filename: string;
  language: string;
  code: string;
}
```

## Props

- `samples` (string): JSON string of sample codes array
- `maxSize` (number): Maximum file size in bytes (default: 10MB)

## Supported Languages

- Python (.py)
- JavaScript (.js)
- TypeScript (.ts)
- Java (.java)
- C (.c)
- C++ (.cpp, .cc, .cxx)
- Rust (.rs)
- Go (.go)

## File Validation

- Maximum file size: 10MB (configurable)
- Supported file types only
- Automatic language detection based on extension

## Testing

Open `index.html` in a browser to test the component in isolation.

## Build Output

The build creates a single ES module at `dist/svelte-uploader.js` that can be imported in any framework.
