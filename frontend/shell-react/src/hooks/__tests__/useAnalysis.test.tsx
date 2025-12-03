import { renderHook, act, waitFor } from '@testing-library/react';
import { useAnalysis } from '../useAnalysis';
import { AppProvider } from '../../context/AppContext';
import { apiClient } from '../../services/api';
import { wsClient } from '../../services/websocket';

// Mock the API client
jest.mock('../../services/api');
jest.mock('../../services/websocket');

const mockApiClient = apiClient as jest.Mocked<typeof apiClient>;
const mockWsClient = wsClient as jest.Mocked<typeof wsClient>;

describe('useAnalysis', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should handle 202 response and update status to queued', async () => {
    const mockResponse = {
      analysisId: 'test-analysis-id',
      status: 'queued' as const,
      websocketUrl: 'ws://test-url'
    };

    mockApiClient.analyze.mockResolvedValue(mockResponse);
    mockWsClient.connect = jest.fn();

    const { result } = renderHook(() => useAnalysis(), {
      wrapper: AppProvider
    });

    await act(async () => {
      await result.current.startAnalysis('test code', 'test.js', 'javascript');
    });

    expect(mockApiClient.analyze).toHaveBeenCalledWith({
      sessionId: expect.any(String),
      code: 'test code',
      filename: 'test.js',
      language: 'javascript'
    });

    expect(mockWsClient.connect).toHaveBeenCalledWith('ws://test-url');
    expect(result.current.isAnalyzing).toBe(true);
    expect(result.current.currentAnalysis?.status).toBe('queued');
  });

  it('should start polling when WebSocket disconnects', async () => {
    const mockResponse = {
      analysisId: 'test-analysis-id',
      status: 'queued' as const,
      websocketUrl: 'ws://test-url'
    };

    const mockAnalysis = {
      id: 'test-analysis-id',
      sessionId: 'test-session',
      filename: 'test.js',
      language: 'javascript',
      status: 'processing' as const,
      createdAt: new Date().toISOString(),
      personaResponses: [],
      synthesis: null
    };

    mockApiClient.analyze.mockResolvedValue(mockResponse);
    mockApiClient.getAnalysis.mockResolvedValue(mockAnalysis);
    mockWsClient.connect = jest.fn();

    const { result } = renderHook(() => useAnalysis(), {
      wrapper: AppProvider
    });

    await act(async () => {
      await result.current.startAnalysis('test code', 'test.js', 'javascript');
    });

    // Simulate WebSocket disconnection by updating connection state
    // Note: This would require exposing the connection state in the hook
    // For now, this is a placeholder for the test structure
  });

  it('should handle analysis errors', async () => {
    const mockError = new Error('Analysis failed');
    mockApiClient.analyze.mockRejectedValue(mockError);

    const { result } = renderHook(() => useAnalysis(), {
      wrapper: AppProvider
    });

    await act(async () => {
      try {
        await result.current.startAnalysis('test code', 'test.js', 'javascript');
      } catch (err) {
        // Expected error
      }
    });

    expect(result.current.error).toBe('Analysis failed');
  });

  it('should stop polling when analysis completes', async () => {
    jest.useFakeTimers();

    const mockResponse = {
      analysisId: 'test-analysis-id',
      status: 'queued' as const,
      websocketUrl: 'ws://test-url'
    };

    const mockCompletedAnalysis = {
      id: 'test-analysis-id',
      sessionId: 'test-session',
      filename: 'test.js',
      language: 'javascript',
      status: 'complete' as const,
      createdAt: new Date().toISOString(),
      personaResponses: [],
      synthesis: {
        summary: 'Test summary',
        recommendations: []
      }
    };

    mockApiClient.analyze.mockResolvedValue(mockResponse);
    mockApiClient.getAnalysis.mockResolvedValue(mockCompletedAnalysis);

    const { result } = renderHook(() => useAnalysis(), {
      wrapper: AppProvider
    });

    await act(async () => {
      await result.current.startAnalysis('test code', 'test.js', 'javascript');
    });

    // Fast-forward time to trigger polling
    act(() => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(result.current.isAnalyzing).toBe(false);
    });

    jest.useRealTimers();
  });
});
