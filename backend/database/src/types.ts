/**
 * Type definitions for database operations
 */

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  max?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
  ssl?: boolean | { rejectUnauthorized: boolean };
}

export interface Session {
  session_id: string;
  created_at: Date;
  last_accessed: Date;
  user_agent?: string;
  ip_address?: string;
}

export interface Analysis {
  id: number;
  session_id: string;
  filename: string;
  language: string;
  code_content: string;
  file_size: number;
  initial_analysis?: any;
  persona_responses?: any;
  synthesis?: any;
  status: 'queued' | 'processing' | 'complete' | 'error';
  error_message?: string;
  processing_time_ms?: number;
  created_at: Date;
  queued_at?: Date;
  completed_at?: Date;
}

export interface CreateAnalysisInput {
  session_id: string;
  filename: string;
  language: string;
  code_content: string;
  file_size: number;
  status?: 'queued' | 'processing';
  queued_at?: Date;
}

export interface UpdateAnalysisInput {
  initial_analysis?: any;
  persona_responses?: any;
  synthesis?: any;
  status?: 'queued' | 'processing' | 'complete' | 'error';
  error_message?: string;
  processing_time_ms?: number;
  queued_at?: Date;
  completed_at?: Date;
}

export interface SampleCode {
  id: number;
  title: string;
  description: string;
  language: string;
  issue_type: string;
  code_content: string;
  expected_issues?: any;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface CreateSampleCodeInput {
  title: string;
  description: string;
  language: string;
  issue_type: string;
  code_content: string;
  expected_issues?: any;
}

export interface WebSocketConnection {
  connection_id: string;
  session_id?: string;
  analysis_id?: number;
  connected_at: Date;
  last_ping: Date;
}

export interface AnalysisQueryParams {
  session_id: string;
  limit?: number;
  offset?: number;
  language?: string;
  status?: string;
  start_date?: Date;
  end_date?: Date;
}

export interface AnalysisSummary {
  id: number;
  session_id: string;
  filename: string;
  language: string;
  file_size: number;
  status: string;
  processing_time_ms?: number;
  created_at: Date;
  queued_at?: Date;
  completed_at?: Date;
  issue_count: number;
  persona_count: number;
  synthesis_summary?: string;
}

export interface AnalysisStats {
  total_analyses: number;
  languages_analyzed: string[];
  avg_processing_time_ms: number;
  total_issues_found: number;
}

export interface CleanupResult {
  deleted_analyses: number;
  deleted_sessions: number;
  deleted_connections: number;
}
