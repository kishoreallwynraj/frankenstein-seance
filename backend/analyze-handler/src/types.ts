/**
 * Type definitions for analyze handler
 */

export interface AnalysisRequest {
  sessionId: string;
  code?: string;
  sampleId?: string;
  filename: string;
  language: string;
}

export interface SNSMessage {
  sessionId: string;
  code?: string;
  sampleId?: string;
  filename: string;
  language: string;
  timestamp: string;
}

export interface WebSocketMessage {
  type: string;
  data: Record<string, unknown>;
}
