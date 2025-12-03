// Analysis types
export interface Issue {
  type: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  lineNumber?: number;
}

export interface PersonaResponse {
  persona: string;
  era: string;
  language: string;
  response: string;
  codeExample?: string;
  avatar: string;
}

export interface SynthesisResult {
  summary: string;
  recommendations: string[];
  codeExample?: string;
}

export interface Analysis {
  id: string;
  sessionId: string;
  filename: string;
  language: string;
  status: 'queued' | 'processing' | 'complete' | 'error';
  initialAnalysis?: Issue[];
  personaResponses?: PersonaResponse[];
  synthesis?: SynthesisResult;
  createdAt: string;
  errorMessage?: string;
}

// History list item (summary view)
export interface HistoryItem {
  id: number;
  filename: string;
  language: string;
  status: 'queued' | 'processing' | 'complete' | 'error';
  created_at: string;
  issue_count: number;
  summary?: string;
}

// History API response
export interface HistoryResponse {
  analyses: HistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// Full analysis details from history
export interface AnalysisDetail {
  id: number;
  filename: string;
  language: string;
  code: string;
  status: 'queued' | 'processing' | 'complete' | 'error';
  created_at: string;
  initial_analysis?: { issues: Issue[] };
  persona_responses?: PersonaResponse[];
  synthesis?: SynthesisResult;
  processing_time_ms?: number;
  error_message?: string;
}

export interface SampleCode {
  id: string;
  title: string;
  description: string;
  language: string;
  issueType: string;
  code: string;
}

// Polyglot service insight
export interface PolyglotInsight {
  service: string;
  insights: string[];
  suggestions: string[];
  code_example?: string;
}

// WebSocket message types
export type WebSocketMessageType = 
  | 'analysis_queued'
  | 'progress' 
  | 'polyglot_insight'
  | 'persona_response' 
  | 'synthesis' 
  | 'complete' 
  | 'error';

export interface WebSocketMessage {
  type: WebSocketMessageType;
  data: {
    persona?: PersonaResponse;
    synthesis?: SynthesisResult;
    polyglotInsight?: PolyglotInsight;
    error?: string;
    message?: string;
    progress?: number;
    analysisId?: string;
  };
}

// WebSocket connection states
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  FAILED = 'failed'
}

// API types
export interface AnalyzeRequest {
  sessionId: string;
  code?: string;
  sampleId?: string;
  filename: string;
  language: string;
}

export interface AnalyzeResponse {
  analysisId: string;
  status: 'queued' | 'processing';
  websocketUrl: string;
}

// Custom element types for Web Components
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'vue-header': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        theme?: string;
      };
      'svelte-uploader': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        samples?: string;
      };
      'angular-personas': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        personas?: string;
        loading?: string;
      };
      'solid-results': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        synthesis?: string;
        recommendations?: string;
      };
    }
  }
}
