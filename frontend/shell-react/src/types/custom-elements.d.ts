// TypeScript declarations for Web Components
// Note: Custom element declarations are in src/types/index.ts

// Custom event types
interface CodeUploadedEvent extends CustomEvent {
  detail: {
    code: string;
    filename: string;
    language: string;
  };
}

interface SampleSelectedEvent extends CustomEvent {
  detail: {
    sampleId: string;
    code: string;
    filename: string;
    language: string;
  };
}

interface PersonaClickedEvent extends CustomEvent {
  detail: {
    persona: {
      name: string;
      era: string;
      response: string;
    };
  };
}

// Extend Window interface for custom events
interface WindowEventMap {
  'code-uploaded': CodeUploadedEvent;
  'sample-selected': SampleSelectedEvent;
  'persona-clicked': PersonaClickedEvent;
}
