/**
 * Type definitions for the orchestrator Lambda function
 */

export interface AnalysisRequest {
  sessionId: string;
  code?: string;
  sampleId?: string;
  filename: string;
  language: string;
}

/**
 * SNS Event types for async processing
 */
export interface SNSMessage {
  sessionId: string;
  code?: string;
  sampleId?: string | number;
  filename: string;
  language: string;
  timestamp: string;
}

export interface SNSRecord {
  Sns: {
    Message: string;
    MessageId: string;
    Timestamp: string;
  };
}

export interface SNSEvent {
  Records: SNSRecord[];
}

export interface Issue {
  type: 'bug' | 'security' | 'performance' | 'code_smell';
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  lineNumber?: number;
  suggestedFix?: string;
}

export interface InitialAnalysis {
  issues: Issue[];
  summary: string;
}

export interface Persona {
  name: string;
  era: string;
  language: string;
  expertise: string;
  style: string;
  avatar: string;
}

export interface PersonaResponse {
  name: string;  // Persona name
  era: string;
  avatar: string;  // Avatar URL/path
  expertise: string;  // Area of expertise
  response: string;
  codeExample?: string;
}

export interface PolyglotServiceResponse {
  service: string;
  insights: string[];
  suggestions: string[];
  codeExample?: string;
}

export interface SynthesisResult {
  summary: string;
  commonThemes: string[];
  uniqueInsights: string[];
  recommendations: string[];
  codeExample?: string;
  finalVerdict: string;
}

export interface AnalysisResult {
  analysisId: string;
  sessionId: string;
  filename: string;
  language: string;
  code_content?: string; // Optional: the actual code being analyzed
  initialAnalysis: InitialAnalysis;
  personaResponses: PersonaResponse[];
  polyglotInsights: PolyglotServiceResponse[];
  synthesis: SynthesisResult;
  status: 'processing' | 'complete' | 'error';
  processingTimeMs: number;
  createdAt: string;
}

export interface WebSocketMessage {
  type: 'analysis_queued' | 'progress' | 'persona_response' | 'polyglot_insight' | 'synthesis' | 'complete' | 'error';
  data: {
    message?: string;
    persona?: PersonaResponse;
    polyglotInsight?: PolyglotServiceResponse;
    synthesis?: SynthesisResult;
    error?: string;
    analysisId?: string;
  };
}

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean | { rejectUnauthorized: boolean };
}

export interface PolyglotServiceConfig {
  pythonServiceUrl: string;
  nodejsServiceUrl: string;
  rustServiceUrl: string;
}
