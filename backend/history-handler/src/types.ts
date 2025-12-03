export interface Analysis {
  id: number;
  session_id: string;
  filename: string;
  language: string;
  code_content: string;
  file_size: number;
  initial_analysis: any;
  persona_responses: any;
  synthesis: any;
  status: 'processing' | 'complete' | 'error';
  error_message?: string;
  processing_time_ms?: number;
  created_at: string;
}

export interface HistoryItem {
  id: number;
  filename: string;
  language: string;
  status: string;
  created_at: string;
  issue_count?: number;
  summary?: string;
}

export interface HistoryResponse {
  analyses: HistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface AnalysisDetailResponse {
  id: number;
  filename: string;
  language: string;
  code: string;
  status: string;
  created_at: string;
  initial_analysis: any;
  persona_responses: any;
  synthesis: any;
  processing_time_ms?: number;
  error_message?: string;
}

export interface HistoryQueryParams {
  sessionId: string;
  page?: number;
  pageSize?: number;
  language?: string;
  startDate?: string;
  endDate?: string;
}

export interface ErrorResponse {
  error: string;
  details?: string;
}
