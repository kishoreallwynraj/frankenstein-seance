import { AnalyzeRequest, AnalyzeResponse, SampleCode, HistoryResponse, AnalysisDetail } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

interface ApiError {
  error: string;
  details?: string;
  statusCode?: number;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    console.log('API Client initialized with base URL:', baseUrl);
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    // Accept both 200 and 202 status codes
    if (!response.ok && response.status !== 202) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      
      try {
        const errorData: ApiError = await response.json();
        errorMessage = errorData.error || errorMessage;
        if (errorData.details) {
          errorMessage += ` - ${errorData.details}`;
        }
      } catch {
        // If JSON parsing fails, use default error message
      }
      
      throw new Error(errorMessage);
    }

    return response.json();
  }

  async analyze(request: AnalyzeRequest): Promise<AnalyzeResponse> {
    console.log('Sending analysis request:', { sessionId: request.sessionId, language: request.language });
    
    try {
      const response = await fetch(`${this.baseUrl}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Id': request.sessionId,
        },
        body: JSON.stringify(request),
      });

      return this.handleResponse<AnalyzeResponse>(response);
    } catch (error) {
      console.error('Analysis request failed:', error);
      throw error;
    }
  }

  async getHistory(sessionId: string, page: number = 1, pageSize: number = 10): Promise<HistoryResponse> {
    console.log('Fetching history for session:', sessionId);
    
    try {
      const response = await fetch(`${this.baseUrl}/history?page=${page}&pageSize=${pageSize}`, {
        headers: {
          'X-Session-Id': sessionId,
        },
      });

      return this.handleResponse<HistoryResponse>(response);
    } catch (error) {
      console.error('Failed to fetch history:', error);
      throw error;
    }
  }

  async getAnalysisDetail(analysisId: number, sessionId: string): Promise<AnalysisDetail> {
    console.log('Fetching analysis:', analysisId);
    
    try {
      const response = await fetch(`${this.baseUrl}/history/${analysisId}`, {
        headers: {
          'X-Session-Id': sessionId,
        },
      });

      return this.handleResponse<AnalysisDetail>(response);
    } catch (error) {
      console.error('Failed to fetch analysis:', error);
      throw error;
    }
  }

  async clearHistory(sessionId: string): Promise<void> {
    console.log('Clearing history for session:', sessionId);
    
    try {
      const response = await fetch(`${this.baseUrl}/history`, {
        method: 'DELETE',
        headers: {
          'X-Session-Id': sessionId,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to clear history: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Failed to clear history:', error);
      throw error;
    }
  }

  async getSamples(): Promise<SampleCode[]> {
    console.log('Fetching sample codes');
    
    try {
      const response = await fetch(`${this.baseUrl}/samples`);
      return this.handleResponse<SampleCode[]>(response);
    } catch (error) {
      console.error('Failed to fetch samples:', error);
      // Return empty array if samples endpoint is not available yet
      return [];
    }
  }

  async uploadFile(file: File, sessionId: string): Promise<{ fileUrl: string; fileId: string }> {
    console.log('Uploading file:', file.name);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('sessionId', sessionId);

      const response = await fetch(`${this.baseUrl}/upload`, {
        method: 'POST',
        headers: {
          'X-Session-Id': sessionId,
        },
        body: formData,
      });

      return this.handleResponse<{ fileUrl: string; fileId: string }>(response);
    } catch (error) {
      console.error('File upload failed:', error);
      throw error;
    }
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
