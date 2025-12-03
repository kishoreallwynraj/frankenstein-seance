import { renderHook, act, waitFor } from '@testing-library/react';
import { AppProvider, useAppState } from '../AppContext';
import { ReactNode } from 'react';

// Mock the API client
jest.mock('../../services/api', () => ({
  apiClient: {
    getHistory: jest.fn().mockResolvedValue([]),
    getSamples: jest.fn().mockResolvedValue([]),
    clearHistory: jest.fn().mockResolvedValue(undefined),
    analyze: jest.fn().mockResolvedValue({
      analysisId: 'test-123',
      status: 'processing',
      websocketUrl: 'ws://localhost:4000/ws'
    })
  }
}));

// Mock WebSocket client
jest.mock('../../services/websocket', () => ({
  wsClient: {
    connect: jest.fn(),
    disconnect: jest.fn(),
    onMessage: jest.fn(() => jest.fn()),
    onConnectionStateChange: jest.fn(() => jest.fn()),
    isConnected: jest.fn(() => false)
  },
  ConnectionState: {
    DISCONNECTED: 'disconnected',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    RECONNECTING: 'reconnecting',
    FAILED: 'failed'
  }
}));

// Mock session utilities
jest.mock('../../utils/session', () => ({
  getSessionInfo: jest.fn(() => ({
    sessionId: 'test-session-123',
    createdAt: new Date().toISOString(),
    lastAccessed: new Date().toISOString(),
    isExpired: false
  })),
  refreshSession: jest.fn()
}));

// Mock state persistence
jest.mock('../../utils/statePersistence', () => ({
  loadAnalysisState: jest.fn(() => null),
  saveAnalysisState: jest.fn(),
  clearAnalysisState: jest.fn(),
  hasPersistedState: jest.fn(() => false)
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <AppProvider>{children}</AppProvider>
);

describe('AppContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should provide initial state', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });

    expect(result.current.sessionId).toBe('test-session-123');
    expect(result.current.currentAnalysis).toBeNull();
    expect(result.current.personaResponses).toEqual([]);
    expect(result.current.synthesis).toBeNull();
    expect(result.current.isAnalyzing).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should start analysis', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });

    const analysis = {
      id: 'test-analysis-1',
      sessionId: 'test-session-123',
      filename: 'test.py',
      language: 'python',
      status: 'processing' as const,
      createdAt: new Date().toISOString()
    };

    act(() => {
      result.current.startAnalysis(analysis);
    });

    expect(result.current.currentAnalysis).toEqual(analysis);
    expect(result.current.isAnalyzing).toBe(true);
    expect(result.current.personaResponses).toEqual([]);
    expect(result.current.synthesis).toBeNull();
  });

  it('should add persona responses', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });

    const persona1 = {
      persona: 'Grace Hopper',
      era: '1960s',
      language: 'COBOL',
      response: 'Test response 1',
      avatar: '/avatars/grace.png'
    };

    const persona2 = {
      persona: 'Dennis Ritchie',
      era: '1970s',
      language: 'C',
      response: 'Test response 2',
      avatar: '/avatars/dennis.png'
    };

    act(() => {
      result.current.addPersonaResponse(persona1);
    });

    expect(result.current.personaResponses).toHaveLength(1);
    expect(result.current.personaResponses[0]).toEqual(persona1);

    act(() => {
      result.current.addPersonaResponse(persona2);
    });

    expect(result.current.personaResponses).toHaveLength(2);
    expect(result.current.personaResponses[1]).toEqual(persona2);
  });

  it('should set synthesis', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });

    const synthesis = {
      summary: 'Test synthesis summary',
      recommendations: ['Recommendation 1', 'Recommendation 2'],
      codeExample: 'def example(): pass'
    };

    act(() => {
      result.current.setSynthesis(synthesis);
    });

    expect(result.current.synthesis).toEqual(synthesis);
  });

  it('should set error', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });

    act(() => {
      result.current.setError('Test error message');
    });

    expect(result.current.error).toBe('Test error message');

    act(() => {
      result.current.setError(null);
    });

    expect(result.current.error).toBeNull();
  });

  it('should reset analysis', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });

    // Set up some state
    const analysis = {
      id: 'test-analysis-1',
      sessionId: 'test-session-123',
      filename: 'test.py',
      language: 'python',
      status: 'processing' as const,
      createdAt: new Date().toISOString()
    };

    const persona = {
      persona: 'Grace Hopper',
      era: '1960s',
      language: 'COBOL',
      response: 'Test response',
      avatar: '/avatars/grace.png'
    };

    const synthesis = {
      summary: 'Test synthesis',
      recommendations: ['Rec 1']
    };

    act(() => {
      result.current.startAnalysis(analysis);
      result.current.addPersonaResponse(persona);
      result.current.setSynthesis(synthesis);
      result.current.setError('Test error');
    });

    // Verify state is set
    expect(result.current.currentAnalysis).toEqual(analysis);
    expect(result.current.personaResponses).toHaveLength(1);
    expect(result.current.synthesis).toEqual(synthesis);
    expect(result.current.error).toBe('Test error');

    // Reset
    act(() => {
      result.current.resetAnalysis();
    });

    // Verify state is cleared
    expect(result.current.currentAnalysis).toBeNull();
    expect(result.current.personaResponses).toEqual([]);
    expect(result.current.synthesis).toBeNull();
    expect(result.current.isAnalyzing).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should throw error when used outside provider', () => {
    // Suppress console.error for this test
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    expect(() => {
      renderHook(() => useAppState());
    }).toThrow('useAppState must be used within AppProvider');

    consoleSpy.mockRestore();
  });
});
