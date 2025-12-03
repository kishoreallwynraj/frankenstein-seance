export interface Issue {
  type: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  lineNumber?: number;
}

export interface AnalysisRequest {
  code: string;
  language: string;
  issues: Issue[];
}

export interface AnalysisResponse {
  service: 'nodejs';
  insights: string[];
  suggestions: string[];
  codeExample?: string;
}

export interface ErrorResponse {
  error: string;
  details?: unknown;
}

export interface SecurityIssue {
  type: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  line?: number;
}
