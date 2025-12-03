# Design Document - Frankenstein's Séance

## Overview

Frankenstein's Séance is a polyglot code analysis platform that combines AI-powered analysis with multiple programming language services. The system uses AWS Bedrock (Claude) to generate personas of legendary programmers who review code from their unique perspectives. The architecture stitches together incompatible technologies (React frontend, Node.js orchestration, Python/Rust services, AI) into one cohesive application.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CloudFront CDN                          │
│                  (Global Edge Caching)                      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                   S3 Static Hosting                         │
│              React Frontend (SPA)                           │
│   - Haunted Laboratory UI                                   │
│   - File Upload / Sample Selection                          │
│   - Real-time Results Display                               │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTPS
┌─────────────────────────────────────────────────────────────┐
│                    API Gateway                              │
│   REST API: /upload, /analyze, /history                    │
│   WebSocket: /ws (real-time updates)                        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              Lambda Functions (Node.js/TypeScript)          │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │   Upload     │  │  Orchestrator│  │   History    │    │
│  │   Handler    │  │   (Main AI)  │  │   Handler    │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
└─────────────────────────────────────────────────────────────┘
         ↓                    ↓                    ↓
    ┌────────┐         ┌──────────┐         ┌──────────┐
    │   S3   │         │ Bedrock  │         │   RDS    │
    │ (Code) │         │ (Claude) │         │PostgreSQL│
    └────────┘         └──────────┘         └──────────┘
                             ↓
                ┌────────────┴────────────┐
                ↓                         ↓
    ┌──────────────────┐
    │  Polyglot Services│
    │                   │
    │  - Python Service │
    │  - Node.js Service│
    │  - Rust Service   │
    │                   │
    │  (ECS Fargate or  │
    │   Lambda)         │
    └──────────────────┘
```

### Component Architecture

```
Frontend (React)
├── Components
│   ├── LaboratoryUI (main container)
│   ├── CodeUploader (file upload + samples)
│   ├── AnalysisProgress (loading animations)
│   ├── PersonaCard (individual spirit responses)
│   ├── SynthesisPanel (final recommendation)
│   └── HistoryPanel (previous analyses)
├── Services
│   ├── ApiClient (REST calls)
│   ├── WebSocketClient (real-time updates)
│   └── SessionManager (localStorage handling)
└── State Management
    └── React Context + Hooks

Backend (Lambda)
├── upload-handler
│   ├── Validate file
│   ├── Store in S3
│   └── Trigger analysis
├── orchestrator
│   ├── Call Bedrock for initial analysis
│   ├── Route to polyglot services
│   ├── Collect responses
│   ├── Call Bedrock for synthesis
│   └── Stream results via WebSocket
└── history-handler
    ├── Fetch user's analyses
    └── Return formatted results

Polyglot Services
├── Python Service (FastAPI)
│   ├── AST parsing
│   ├── Linting (pylint, flake8)
│   └── Modern Python perspective
├── Node.js Service (Express)
│   ├── ESLint analysis
│   ├── JavaScript ecosystem perspective
│   └── Async/callback pattern analysis
└── Rust Service (Axum)
    ├── Memory safety analysis
    ├── Ownership pattern suggestions
    └── Performance optimization hints
```

## Microfrontend Communication

### Inter-Component Communication

**Method 1: Custom Events (Child → Parent)**
```typescript
// Svelte uploader dispatches event
const event = new CustomEvent('code-uploaded', {
  detail: { code, filename, language },
  bubbles: true,
  composed: true  // Cross shadow DOM boundary
});
this.dispatchEvent(event);

// React shell listens
useEffect(() => {
  const handler = (e: CustomEvent) => {
    handleCodeUpload(e.detail);
  };
  window.addEventListener('code-uploaded', handler);
  return () => window.removeEventListener('code-uploaded', handler);
}, []);
```

**Method 2: Props (Parent → Child)**
```typescript
// React shell passes data via attributes
<angular-personas 
  personas={JSON.stringify(personas)}
  loading={isAnalyzing.toString()}
/>

// Angular component receives
@Input() 
set personas(value: string) {
  this._personas = JSON.parse(value);
}
```

**Method 3: Shared State (Optional)**
```typescript
// Simple event bus for complex scenarios
class EventBus {
  private listeners = new Map();
  
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }
  
  emit(event: string, data: any) {
    this.listeners.get(event)?.forEach(cb => cb(data));
  }
}

export const eventBus = new EventBus();
```

## Components and Interfaces

### 1. Frontend Application

**Technology:** React 18 + TypeScript + Vite

**Key Components:**

#### LaboratoryUI (React Shell)
- Main container with spooky theme
- Manages overall application state
- Coordinates between microfrontend components
- Loads Web Components from each framework
- Handles inter-component communication via Custom Events

```typescript
// React Shell Component
import { useEffect } from 'react';
import './microfrontends/vue-header.js';
import './microfrontends/svelte-uploader.js';
import './microfrontends/angular-personas.js';
import './microfrontends/solid-results.js';

function LaboratoryUI() {
  useEffect(() => {
    // Listen for events from microfrontends
    window.addEventListener('code-uploaded', handleCodeUpload);
    window.addEventListener('persona-clicked', handlePersonaClick);
  }, []);
  
  return (
    <div className="laboratory-container">
      <vue-header theme="spooky" />
      
      <div className="main-content">
        <svelte-uploader 
          onCodeSubmit={handleCodeSubmit}
          samples={sampleCodes}
        />
        
        <angular-personas 
          personas={personas}
          loading={isAnalyzing}
        />
      </div>
      
      <solid-results 
        synthesis={synthesis}
        recommendations={recommendations}
      />
    </div>
  );
}
```

#### CodeUploader (Svelte Web Component)
```typescript
// svelte-uploader.svelte
<svelte:options tag="svelte-uploader" />

<script lang="ts">
  export let samples: SampleCode[] = [];
  
  function handleUpload(file: File) {
    // Dispatch custom event for React shell
    const event = new CustomEvent('code-uploaded', {
      detail: { file, filename: file.name }
    });
    window.dispatchEvent(event);
  }
</script>

<div class="uploader-container">
  <div class="microfrontend-badge svelte">
    <span class="framework-icon">🔥</span>
    <span class="framework-name">Svelte</span>
  </div>
  
  <!-- Drag-and-drop file upload -->
  <!-- Sample code selection dropdown -->
  <!-- Language auto-detection -->
  <!-- File size validation (max 10MB) -->
</div>

<style>
  .microfrontend-badge {
    position: absolute;
    top: 8px;
    right: 8px;
    background: rgba(255, 62, 0, 0.1);
    border: 1px solid rgba(255, 62, 0, 0.3);
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 10px;
    display: flex;
    align-items: center;
    gap: 4px;
  }
</style>
```

#### AnalysisProgress
```typescript
interface AnalysisProgressProps {
  status: 'idle' | 'analyzing' | 'complete' | 'error';
  currentStep: string;
}

// Features:
// - Animated candles lighting up
// - Spirit awakening animations
// - Progress messages ("Channeling Grace Hopper...")
```

#### PersonaCard (Angular Web Component)
```typescript
// persona-cards.component.ts
import { Component, Input, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { createCustomElement } from '@angular/elements';

@Component({
  selector: 'angular-personas',
  template: `
    <div class="personas-container">
      <div class="microfrontend-badge angular">
        <span class="framework-icon">🅰️</span>
        <span class="framework-name">Angular</span>
      </div>
      
      <div *ngFor="let persona of personas" class="persona-card">
        <img [src]="persona.avatar" [alt]="persona.name" />
        <h3>{{ persona.name }}</h3>
        <p class="era">{{ persona.era }} - {{ persona.language }}</p>
        <div class="response">{{ persona.response }}</div>
        <pre *ngIf="persona.codeExample">
          <code [highlight]="persona.codeExample"></code>
        </pre>
      </div>
    </div>
  `,
  styles: [`
    .microfrontend-badge.angular {
      background: rgba(221, 0, 49, 0.1);
      border: 1px solid rgba(221, 0, 49, 0.3);
    }
    .persona-card {
      animation: fadeInGlow 0.5s ease-in;
    }
  `]
})
export class PersonaCardsComponent {
  @Input() personas: Persona[] = [];
  @Input() loading: boolean = false;
}

// Convert to Web Component
const PersonaCardsElement = createCustomElement(PersonaCardsComponent, { injector });
customElements.define('angular-personas', PersonaCardsElement);
```

#### SynthesisPanel (Solid.js Web Component)
```typescript
// results-panel.tsx (Solid.js)
import { customElement } from 'solid-element';
import { createSignal, For } from 'solid-js';

customElement('solid-results', (props: any) => {
  const [synthesis, setSynthesis] = createSignal(props.synthesis);
  
  return (
    <div class="results-container">
      <div class="microfrontend-badge solid">
        <span class="framework-icon">💠</span>
        <span class="framework-name">Solid.js</span>
      </div>
      
      <h2>The Final Verdict</h2>
      <p class="summary">{synthesis().summary}</p>
      
      <h3>Recommendations</h3>
      <ul>
        <For each={synthesis().recommendations}>
          {(rec) => <li>{rec}</li>}
        </For>
      </ul>
      
      {synthesis().codeExample && (
        <pre>
          <code>{synthesis().codeExample}</code>
        </pre>
      )}
    </div>
  );
});
```

### 2. API Gateway

**Endpoints:**

```
REST API:
POST   /api/upload          - Upload code file
POST   /api/analyze         - Analyze code (with sample ID or code content)
GET    /api/history         - Get user's analysis history
GET    /api/history/{id}    - Get specific analysis
DELETE /api/history         - Clear user's history
GET    /api/samples         - Get available sample codes

WebSocket:
/ws                          - Real-time analysis updates
```

**Request/Response Formats:**

```typescript
// POST /api/analyze
Request: {
  sessionId: string;
  code?: string;           // Either code content
  sampleId?: string;       // Or sample ID
  filename: string;
  language: string;
}

Response: {
  analysisId: string;
  status: 'queued' | 'processing';
  websocketUrl: string;
}

// WebSocket Messages
{
  type: 'progress' | 'persona_response' | 'synthesis' | 'complete' | 'error';
  data: {
    persona?: PersonaResponse;
    synthesis?: SynthesisResult;
    error?: string;
  };
}
```

### 3. Lambda Functions

#### Upload Handler
```typescript
// Function: upload-handler
// Runtime: Node.js 20
// Memory: 512MB
// Timeout: 30s

async function handler(event: APIGatewayEvent) {
  // 1. Extract file from multipart form data
  // 2. Validate file type and size
  // 3. Generate unique file ID
  // 4. Upload to S3 bucket
  // 5. Return file URL and metadata
}
```

#### Orchestrator (Main Analysis Engine)
```typescript
// Function: analysis-orchestrator
// Runtime: Node.js 20
// Memory: 1024MB
// Timeout: 5 minutes

async function handler(event: APIGatewayEvent) {
  // 1. Retrieve code from S3 or sample library
  // 2. Call Bedrock for initial analysis
  // 3. Parse issues and categorize
  // 4. Call polyglot services in parallel
  // 5. Stream persona responses via WebSocket
  // 6. Call Bedrock for synthesis
  // 7. Store results in RDS
  // 8. Send completion message
}
```

#### History Handler
```typescript
// Function: history-handler
// Runtime: Node.js 20
// Memory: 256MB
// Timeout: 10s

async function handler(event: APIGatewayEvent) {
  // 1. Extract session ID from headers
  // 2. Query RDS for user's analyses
  // 3. Format and return results
}
```

### 4. AWS Bedrock Integration

**Model:** Claude 3 Sonnet (anthropic.claude-3-sonnet-20240229-v1:0)

**Prompt Structure:**

```typescript
// Initial Analysis Prompt
const analysisPrompt = `
You are an expert code reviewer. Analyze the following ${language} code and identify:
1. Bugs and errors
2. Security vulnerabilities
3. Performance issues
4. Code smells and anti-patterns
5. Opportunities for improvement

Code:
${code}

Provide a structured analysis with specific line numbers and severity levels.
`;

// Persona Prompt Template
const personaPrompt = `
You are ${personaName}, the legendary ${era} programmer known for ${expertise}.

A developer has submitted this code with the following issues:
${issues}

Review this code from your unique perspective as ${personaName}. 
- Use your characteristic speaking style and philosophy
- Reference concepts and patterns from your era (${era})
- Provide specific suggestions in ${language} style
- Include a brief code example if relevant
- You may disagree with modern practices if it fits your character

Code:
${code}

Respond as ${personaName} would, staying in character.
`;

// Synthesis Prompt
const synthesisPrompt = `
You have received code reviews from multiple legendary programmers:

${personaResponses}

Synthesize these perspectives into a unified recommendation:
1. Identify common themes and agreements
2. Highlight unique insights from each era
3. Provide prioritized action items
4. Include a final code example incorporating the best suggestions

Be concise but comprehensive.
`;
```

**Personas Configuration:**

```typescript
const personas = [
  {
    name: "Grace Hopper",
    era: "1960s",
    language: "COBOL",
    expertise: "debugging, compiler design, and making code readable",
    style: "Direct, practical, focused on clarity and maintainability",
    avatar: "grace-hopper.png"
  },
  {
    name: "Dennis Ritchie",
    era: "1970s",
    language: "C",
    expertise: "systems programming, Unix philosophy, and simplicity",
    style: "Minimalist, efficiency-focused, skeptical of complexity",
    avatar: "dennis-ritchie.png"
  },
  {
    name: "Bjarne Stroustrup",
    era: "1980s",
    language: "C++",
    expertise: "object-oriented design, performance, and abstraction",
    style: "Balanced, pragmatic, advocates for zero-cost abstractions",
    avatar: "bjarne-stroustrup.png"
  },
  {
    name: "Guido van Rossum",
    era: "1990s-2000s",
    language: "Python",
    expertise: "readability, simplicity, and developer happiness",
    style: "Friendly, emphasizes code readability and Pythonic idioms",
    avatar: "guido-van-rossum.png"
  },
  {
    name: "Graydon Hoare",
    era: "2010s",
    language: "Rust",
    expertise: "memory safety, concurrency, and zero-cost abstractions",
    style: "Safety-focused, modern, advocates for compile-time guarantees",
    avatar: "graydon-hoare.png"
  }
];
```

### 5. Polyglot Services

#### Python Service (FastAPI)

```python
# Endpoint: POST /analyze
# Port: 8001

from fastapi import FastAPI
from pydantic import BaseModel

class AnalysisRequest(BaseModel):
    code: str
    language: str
    issues: list[dict]

class AnalysisResponse(BaseModel):
    service: str = "python"
    insights: list[str]
    suggestions: list[str]
    code_example: str | None = None

@app.post("/analyze")
async def analyze_code(request: AnalysisRequest):
    # 1. Parse code with AST
    # 2. Run static analysis (pylint, mypy)
    # 3. Check for Python-specific patterns
    # 4. Generate suggestions
    # 5. Return structured response
    pass
```

#### Node.js Service (Express)

```typescript
// Endpoint: POST /analyze
// Port: 8002

interface AnalysisRequest {
  code: string;
  language: string;
  issues: Array<{type: string; description: string}>;
}

interface AnalysisResponse {
  service: 'nodejs';
  insights: string[];
  suggestions: string[];
  codeExample?: string;
}

app.post('/analyze', async (req, res) => {
  // 1. Parse JavaScript/TypeScript with Babel/TS compiler
  // 2. Run ESLint analysis
  // 3. Check for async/callback patterns
  // 4. Identify npm package opportunities
  // 5. Return structured response
});
```

#### Rust Service (Axum)

```rust
// Endpoint: POST /analyze
// Port: 8003

use axum::{Json, Router};
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
struct AnalysisRequest {
    code: String,
    language: String,
    issues: Vec<Issue>,
}

#[derive(Serialize)]
struct AnalysisResponse {
    service: String,
    insights: Vec<String>,
    suggestions: Vec<String>,
    code_example: Option<String>,
}

async fn analyze_code(Json(req): Json<AnalysisRequest>) -> Json<AnalysisResponse> {
    // 1. Analyze for memory safety issues
    // 2. Check ownership patterns
    // 3. Identify potential unsafe code
    // 4. Suggest Rust-style improvements
    // 5. Return structured response
}
```

## Data Models

### Database Schema (PostgreSQL)

```sql
-- Sessions table
CREATE TABLE sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_accessed TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_session_created (created_at)
);

-- Analyses table
CREATE TABLE analyses (
    id SERIAL PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES sessions(session_id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    language VARCHAR(50) NOT NULL,
    code_content TEXT NOT NULL,  -- Encrypted
    file_size INTEGER NOT NULL,
    
    -- Analysis results (JSONB for flexibility)
    initial_analysis JSONB,
    persona_responses JSONB,
    synthesis JSONB,
    
    -- Metadata
    status VARCHAR(50) DEFAULT 'processing',  -- processing, complete, error
    error_message TEXT,
    processing_time_ms INTEGER,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_session_analyses (session_id, created_at DESC),
    INDEX idx_created_at (created_at)
);

-- Sample codes table
CREATE TABLE sample_codes (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    language VARCHAR(50) NOT NULL,
    issue_type VARCHAR(100) NOT NULL,  -- memory_leak, security, performance, etc.
    code_content TEXT NOT NULL,
    expected_issues JSONB,  -- Pre-defined issues for consistent demos
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Auto-cleanup old data (30 days)
CREATE OR REPLACE FUNCTION cleanup_old_analyses()
RETURNS void AS $$
BEGIN
    DELETE FROM analyses WHERE created_at < NOW() - INTERVAL '30 days';
    DELETE FROM sessions WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup (via AWS EventBridge)
```

### Session Management

**Browser localStorage:**
```javascript
// Stores session ID for user identification
localStorage.setItem('sessionId', 'abc-123-def-456');
```

**PostgreSQL sessions table:**
```sql
-- Tracks session metadata and rate limiting
SELECT * FROM sessions WHERE session_id = 'abc-123-def-456';
```

**Rate Limiting:**
Implemented in Lambda using in-memory counters or PostgreSQL queries:
```sql
-- Count requests in last hour
SELECT COUNT(*) FROM analyses 
WHERE session_id = ? 
AND created_at > NOW() - INTERVAL '1 hour';
```

## Error Handling

### Error Categories

```typescript
enum ErrorType {
  VALIDATION_ERROR = 'VALIDATION_ERROR',           // 400
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',    // 429
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',     // 503
  AI_API_ERROR = 'AI_API_ERROR',                   // 502
  INTERNAL_ERROR = 'INTERNAL_ERROR'                // 500
}

interface ErrorResponse {
  error: {
    type: ErrorType;
    message: string;
    details?: any;
    retryAfter?: number;  // For rate limiting
  };
}
```

### Retry Strategy

```typescript
const retryConfig = {
  maxRetries: 3,
  backoffMultiplier: 2,
  initialDelay: 1000,  // 1 second
  
  // Retry on these errors
  retryableErrors: [
    'ECONNRESET',
    'ETIMEDOUT',
    'ThrottlingException',
    'ServiceUnavailable'
  ]
};

async function withRetry<T>(
  fn: () => Promise<T>,
  config = retryConfig
): Promise<T> {
  let lastError;
  
  for (let i = 0; i < config.maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (!isRetryable(error)) throw error;
      
      const delay = config.initialDelay * Math.pow(config.backoffMultiplier, i);
      await sleep(delay);
    }
  }
  
  throw lastError;
}
```

### Circuit Breaker Pattern

```typescript
class CircuitBreaker {
  private failureCount = 0;
  private lastFailureTime = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  
  constructor(
    private threshold = 5,           // Failures before opening
    private timeout = 60000,         // 1 minute
    private resetTimeout = 30000     // 30 seconds
  ) {}
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.resetTimeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  private onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }
  
  private onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
    }
  }
}
```

## Testing Strategy

### Unit Tests

```typescript
// Frontend (Vitest + React Testing Library)
describe('CodeUploader', () => {
  it('should accept valid code files');
  it('should reject files over 10MB');
  it('should display sample codes');
  it('should auto-detect language');
});

// Backend (Jest)
describe('Orchestrator', () => {
  it('should call Bedrock with correct prompt');
  it('should handle Bedrock API errors');
  it('should call polyglot services in parallel');
  it('should synthesize results correctly');
});

// Polyglot Services (pytest, jest, cargo test)
describe('Python Service', () => {
  it('should analyze Python code');
  it('should detect common issues');
  it('should return structured response');
});
```

### Integration Tests

```typescript
describe('End-to-End Analysis', () => {
  it('should complete full analysis flow', async () => {
    // 1. Upload code
    // 2. Verify WebSocket connection
    // 3. Receive persona responses
    // 4. Receive synthesis
    // 5. Verify stored in database
  });
  
  it('should handle service failures gracefully');
  it('should respect rate limits');
});
```

### Load Testing

```typescript
// Artillery.io configuration
config:
  target: 'https://api.frankenstein-seance.com'
  phases:
    - duration: 60
      arrivalRate: 10  // 10 requests/second
      
scenarios:
  - name: 'Analyze code'
    flow:
      - post:
          url: '/api/analyze'
          json:
            code: '{{ sampleCode }}'
            language: 'python'
```

## Security Considerations

### Input Validation

```typescript
// File upload validation
const ALLOWED_EXTENSIONS = ['.py', '.js', '.ts', '.java', '.c', '.cpp', '.rs', '.go'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;  // 10MB

function validateUpload(file: File): ValidationResult {
  // Check extension
  // Check size
  // Check content (not executable)
  // Scan for malicious patterns
}
```

### Rate Limiting

```typescript
// Per session limits
const RATE_LIMITS = {
  uploads: { max: 10, window: 3600 },      // 10 per hour
  analyses: { max: 20, window: 3600 },     // 20 per hour
  history: { max: 100, window: 3600 }      // 100 per hour
};
```

### Data Encryption

```typescript
// Encrypt code content before storing
import { KMS } from 'aws-sdk';

async function encryptCode(code: string): Promise<string> {
  const kms = new KMS();
  const result = await kms.encrypt({
    KeyId: process.env.KMS_KEY_ID,
    Plaintext: Buffer.from(code)
  }).promise();
  
  return result.CiphertextBlob.toString('base64');
}
```

## Performance Optimizations

### Caching Strategy

```typescript
// Sample codes cached in Lambda memory (loaded at startup)
const sampleCodes = await loadSamplesFromDB();

// In-memory rate limiting (per Lambda instance)
const rateLimitMap = new Map<string, number>();

// For production, could add Redis or DynamoDB for distributed caching
// For demo, in-memory and PostgreSQL queries are sufficient
```

### Parallel Processing

```typescript
// Call all polyglot services simultaneously
const [pythonResult, nodeResult, rustResult] = await Promise.allSettled([
  callPythonService(code),
  callNodeService(code),
  callRustService(code)
]);

// Continue even if some services fail
const successfulResults = results
  .filter(r => r.status === 'fulfilled')
  .map(r => r.value);
```

### Database Optimization

```sql
-- Indexes for common queries
CREATE INDEX idx_session_analyses ON analyses(session_id, created_at DESC);
CREATE INDEX idx_created_at ON analyses(created_at);

-- Partition by month for easier cleanup
CREATE TABLE analyses_2024_11 PARTITION OF analyses
    FOR VALUES FROM ('2024-11-01') TO ('2024-12-01');
```

## Deployment Architecture

### AWS CDK Stack

```typescript
// infrastructure/lib/frankenstein-stack.ts

export class FrankensteinStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    
    // S3 bucket for frontend
    const websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      websiteIndexDocument: 'index.html',
      publicReadAccess: true,
      removalPolicy: RemovalPolicy.DESTROY
    });
    
    // CloudFront distribution
    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(websiteBucket)
      }
    });
    
    // API Gateway
    const api = new apigateway.RestApi(this, 'Api', {
      restApiName: 'Frankenstein Seance API'
    });
    
    // Lambda functions
    const orchestrator = new lambda.Function(this, 'Orchestrator', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/orchestrator'),
      timeout: Duration.minutes(5),
      memorySize: 1024,
      environment: {
        BEDROCK_MODEL_ID: 'anthropic.claude-3-sonnet-20240229-v1:0',
        RDS_HOST: rds.dbInstanceEndpointAddress,
        RDS_DATABASE: 'frankenstein_seance',
        RDS_USER: 'admin'
      }
    });
    
    // RDS PostgreSQL
    const rds = new rds.DatabaseInstance(this, 'Database', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15
      }),
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO
      ),
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      backupRetention: Duration.days(7)
    });
    
    // ECS Cluster for polyglot services
    const cluster = new ecs.Cluster(this, 'Cluster', {
      vpc: vpc
    });
    
    // Fargate services for Python, Node.js, Rust
    // ... (service definitions)
  }
}
```

## Visual Framework Indicators

### Framework Badge Design

Each microfrontend displays a badge showing which framework powers it. This makes the "Frankenstein stitching" visible to users and judges.

**Badge Styling:**
```css
.microfrontend-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  backdrop-filter: blur(10px);
  cursor: help;
  transition: all 0.3s ease;
  z-index: 100;
}

.microfrontend-badge:hover {
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

/* Framework-specific colors */
.microfrontend-badge.react {
  background: rgba(97, 218, 251, 0.15);
  border: 1px solid rgba(97, 218, 251, 0.4);
  color: #61dafb;
}

.microfrontend-badge.vue {
  background: rgba(66, 184, 131, 0.15);
  border: 1px solid rgba(66, 184, 131, 0.4);
  color: #42b883;
}

.microfrontend-badge.svelte {
  background: rgba(255, 62, 0, 0.15);
  border: 1px solid rgba(255, 62, 0, 0.4);
  color: #ff3e00;
}

.microfrontend-badge.angular {
  background: rgba(221, 0, 49, 0.15);
  border: 1px solid rgba(221, 0, 49, 0.4);
  color: #dd0031;
}

.microfrontend-badge.solid {
  background: rgba(118, 169, 250, 0.15);
  border: 1px solid rgba(118, 169, 250, 0.4);
  color: #76a9fa;
}
```

**Badge HTML Structure:**
```html
<div class="microfrontend-badge vue" title="This component is built with Vue.js">
  <span class="framework-icon">⚡</span>
  <span class="framework-name">Vue.js</span>
</div>
```

**Framework Icons:**
- React: ⚛️ (atom symbol)
- Vue: ⚡ (lightning bolt)
- Svelte: 🔥 (fire)
- Angular: 🅰️ (A symbol)
- Solid: 💠 (diamond)

**Tooltip on Hover:**
```typescript
// Enhanced tooltip showing more info
<div class="microfrontend-badge vue" 
     data-tooltip="This header is built with Vue.js 3 and compiled to a Web Component">
  <span class="framework-icon">⚡</span>
  <span class="framework-name">Vue.js</span>
</div>
```

### "Stitching" Visual Effect

To emphasize the Frankenstein theme, add visual "stitches" between components:

```css
/* Stitching effect between microfrontends */
.component-container::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 0;
  right: 0;
  height: 20px;
  background-image: repeating-linear-gradient(
    90deg,
    transparent,
    transparent 10px,
    #666 10px,
    #666 12px
  );
  opacity: 0.3;
}

/* Animated stitching on load */
@keyframes stitch {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}

.component-container.loaded::after {
  animation: stitch 1s ease-out;
}
```

### Framework Info Panel (Optional)

Add a collapsible panel showing the microfrontend architecture:

```html
<div class="architecture-info">
  <button class="toggle-info">
    🧟‍♂️ See the Frankenstein Architecture
  </button>
  
  <div class="info-panel">
    <h3>Stitched Together From:</h3>
    <ul>
      <li><span class="icon">⚛️</span> React 18 - Shell & Orchestration</li>
      <li><span class="icon">⚡</span> Vue 3 - Header Component</li>
      <li><span class="icon">🔥</span> Svelte 4 - Code Uploader</li>
      <li><span class="icon">🅰️</span> Angular 17 - Persona Cards</li>
      <li><span class="icon">💠</span> Solid.js - Results Panel</li>
    </ul>
    <p>All integrated via Web Components!</p>
  </div>
</div>
```

## Monitoring and Observability

### CloudWatch Dashboards

```typescript
const dashboard = new cloudwatch.Dashboard(this, 'Dashboard', {
  dashboardName: 'Frankenstein-Seance'
});

dashboard.addWidgets(
  new cloudwatch.GraphWidget({
    title: 'API Requests',
    left: [api.metricCount()]
  }),
  new cloudwatch.GraphWidget({
    title: 'Lambda Duration',
    left: [orchestrator.metricDuration()]
  }),
  new cloudwatch.GraphWidget({
    title: 'Error Rate',
    left: [orchestrator.metricErrors()]
  })
);
```

### Logging Strategy

```typescript
// Structured logging
import { Logger } from '@aws-lambda-powertools/logger';

const logger = new Logger({ serviceName: 'orchestrator' });

logger.info('Analysis started', {
  sessionId,
  analysisId,
  language,
  fileSize
});

logger.error('Bedrock API error', {
  error: error.message,
  analysisId,
  retryCount
});
```

## Design Decisions and Rationale

### Why Microfrontends for the UI?
- **Frankenstein Theme**: Literally stitching incompatible frameworks together
- **Technical Showcase**: Demonstrates advanced frontend architecture
- **Unique Factor**: No other hackathon entry will have this
- **Educational**: Shows how different frameworks can coexist
- **Trade-off**: More complex build process, but worth it for the theme

### Why Web Components for Integration?
- **Standard**: Browser-native technology
- **Framework Agnostic**: Works with any framework
- **Encapsulation**: Each component is isolated
- **Communication**: Custom Events for inter-component messaging
- **Trade-off**: Some framework features limited, but sufficient for our needs

### Why These 5 Frameworks?
- **React**: Most popular, good for shell/orchestration
- **Vue**: Different reactivity model, elegant syntax
- **Svelte**: Compiler-based, minimal runtime, fast
- **Angular**: Full framework, enterprise-grade, different philosophy
- **Solid.js**: Modern, fine-grained reactivity, performant
- **Together**: Represents different eras and philosophies of frontend development

### Why Lambda over ECS for Main API?
- **Cost**: Pay per request, not per hour
- **Scalability**: Auto-scales to zero
- **Simplicity**: No container orchestration needed
- **Trade-off**: 5-minute timeout limit (acceptable for our use case)

### Why ECS Fargate for Polyglot Services?
- **Flexibility**: Can run any language/runtime
- **Persistent**: Always available (no cold starts)
- **Cost**: Predictable pricing for always-on services
- **Trade-off**: More expensive than Lambda for low traffic

### Why PostgreSQL over DynamoDB?
- **Relational**: Natural fit for session → analyses relationship
- **Queries**: Complex queries for history filtering
- **Familiarity**: Easier to work with for most developers
- **Trade-off**: Less scalable than DynamoDB (but sufficient for hackathon)

### Why No Redis for This Project?
- **Simplicity**: One less service to manage for a demo
- **Cost**: Saves ~$15/month
- **Sufficient**: PostgreSQL performance is adequate for demo traffic
- **Trade-off**: Slightly slower than Redis caching, but acceptable for hackathon scope
- **Future**: Could add Redis later for production scaling

### Why Bedrock over OpenAI API?
- **AWS Integration**: Native AWS service
- **Privacy**: Data doesn't leave AWS
- **Cost**: Competitive pricing
- **Trade-off**: Fewer model options than OpenAI

## Next Steps

1. Review and approve this design
2. Create implementation tasks
3. Set up AWS infrastructure
4. Begin Phase 1 implementation
