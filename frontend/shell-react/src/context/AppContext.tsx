import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Analysis, PersonaResponse, SynthesisResult, SampleCode } from '../types';
import { getSessionInfo, refreshSession } from '../utils/session';
import { apiClient } from '../services/api';
import { 
  saveAnalysisState, 
  loadAnalysisState, 
  clearAnalysisState,
  hasPersistedState 
} from '../utils/statePersistence';
import { eventBus, EventNames } from '../services/eventBus';
import { wsClient, ConnectionState } from '../services/websocket';

interface AppState {
  sessionId: string;
  currentAnalysis: Analysis | null;
  personaResponses: PersonaResponse[];
  synthesis: SynthesisResult | null;
  isAnalyzing: boolean;
  error: string | null;
  history: Analysis[];
  samples: SampleCode[];
  wsConnectionState: ConnectionState;
}

interface AppContextType extends AppState {
  setCurrentAnalysis: (analysis: Analysis | null) => void;
  addPersonaResponse: (response: PersonaResponse) => void;
  setPersonaResponses: (responses: PersonaResponse[]) => void;
  setSynthesis: (synthesis: SynthesisResult | null) => void;
  setIsAnalyzing: (isAnalyzing: boolean) => void;
  setError: (error: string | null) => void;
  loadHistory: () => Promise<void>;
  loadSamples: () => Promise<void>;
  clearHistory: () => Promise<void>;
  resetAnalysis: () => void;
  startAnalysis: (analysis: Analysis) => void;
  connectWebSocket: (url: string) => void;
  disconnectWebSocket: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => {
    // Try to restore state from localStorage on mount
    const persistedState = loadAnalysisState();
    const sessionInfo = getSessionInfo();
    
    return {
      sessionId: sessionInfo.sessionId,
      currentAnalysis: persistedState?.currentAnalysis || null,
      personaResponses: persistedState?.personaResponses || [],
      synthesis: persistedState?.synthesis || null,
      isAnalyzing: false, // Never restore analyzing state
      error: null,
      history: [],
      samples: [],
      wsConnectionState: ConnectionState.DISCONNECTED
    };
  });

  // Persist state changes to localStorage
  useEffect(() => {
    if (state.currentAnalysis || state.personaResponses.length > 0 || state.synthesis) {
      saveAnalysisState({
        currentAnalysis: state.currentAnalysis,
        personaResponses: state.personaResponses,
        synthesis: state.synthesis,
        isAnalyzing: state.isAnalyzing,
        timestamp: new Date().toISOString()
      });
    }
  }, [state.currentAnalysis, state.personaResponses, state.synthesis, state.isAnalyzing]);

  // Load samples on mount
  useEffect(() => {
    loadSamples();
    
    // Refresh session on mount
    refreshSession();
  }, []);

  // Monitor WebSocket connection state
  useEffect(() => {
    const unsubscribe = wsClient.onConnectionStateChange((connectionState) => {
      setState(prev => ({ ...prev, wsConnectionState: connectionState }));
    });

    return unsubscribe;
  }, []);

  // Subscribe to event bus events
  useEffect(() => {
    const unsubscribeAnalysisStarted = eventBus.on(EventNames.ANALYSIS_STARTED, (analysis: Analysis) => {
      setState(prev => ({
        ...prev,
        currentAnalysis: analysis,
        personaResponses: [],
        synthesis: null,
        isAnalyzing: true,
        error: null
      }));
    });

    const unsubscribePersonaResponse = eventBus.on(EventNames.PERSONA_RESPONSE, (response: PersonaResponse) => {
      setState(prev => ({
        ...prev,
        personaResponses: [...prev.personaResponses, response]
      }));
    });

    const unsubscribeSynthesisReady = eventBus.on(EventNames.SYNTHESIS_READY, (synthesis: SynthesisResult) => {
      setState(prev => ({ ...prev, synthesis }));
    });

    const unsubscribeAnalysisComplete = eventBus.on(EventNames.ANALYSIS_COMPLETE, () => {
      setState(prev => ({ ...prev, isAnalyzing: false }));
    });

    const unsubscribeAnalysisError = eventBus.on(EventNames.ANALYSIS_ERROR, (error: string) => {
      setState(prev => ({ ...prev, error, isAnalyzing: false }));
    });

    return () => {
      unsubscribeAnalysisStarted();
      unsubscribePersonaResponse();
      unsubscribeSynthesisReady();
      unsubscribeAnalysisComplete();
      unsubscribeAnalysisError();
    };
  }, []);

  const setCurrentAnalysis = useCallback((analysis: Analysis | null) => {
    setState(prev => ({ ...prev, currentAnalysis: analysis }));
  }, []);

  const addPersonaResponse = useCallback((response: PersonaResponse) => {
    setState(prev => ({
      ...prev,
      personaResponses: [...prev.personaResponses, response]
    }));
    // Don't emit event here - it causes duplicate additions via the event listener
  }, []);

  const setPersonaResponses = useCallback((responses: PersonaResponse[]) => {
    setState(prev => ({ ...prev, personaResponses: responses }));
  }, []);

  const setSynthesis = useCallback((synthesis: SynthesisResult | null) => {
    setState(prev => ({ ...prev, synthesis }));
    // Don't emit event here - it would cause duplicate processing via the event listener
  }, []);

  const setIsAnalyzing = useCallback((isAnalyzing: boolean) => {
    setState(prev => ({ ...prev, isAnalyzing }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
    if (error) {
      eventBus.emit(EventNames.ANALYSIS_ERROR, error);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const historyResponse = await apiClient.getHistory(state.sessionId);
      // Store just the analyses array, not the full response
      setState(prev => ({ ...prev, history: historyResponse.analyses as any }));
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  }, [state.sessionId]);

  const loadSamples = useCallback(async () => {
    try {
      const samples = await apiClient.getSamples();
      setState(prev => ({ ...prev, samples }));
    } catch (error) {
      console.error('Failed to load samples:', error);
      // Set empty array on error so UI doesn't break
      setState(prev => ({ ...prev, samples: [] }));
    }
  }, []);

  const clearHistory = useCallback(async () => {
    try {
      await apiClient.clearHistory(state.sessionId);
      setState(prev => ({ ...prev, history: [] }));
    } catch (error) {
      console.error('Failed to clear history:', error);
      throw error;
    }
  }, [state.sessionId]);

  const resetAnalysis = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentAnalysis: null,
      personaResponses: [],
      synthesis: null,
      isAnalyzing: false,
      error: null
    }));
    clearAnalysisState();
  }, []);

  const startAnalysis = useCallback((analysis: Analysis) => {
    setState(prev => ({
      ...prev,
      currentAnalysis: analysis,
      personaResponses: [],
      synthesis: null,
      isAnalyzing: true,
      error: null
    }));
    eventBus.emit(EventNames.ANALYSIS_STARTED, analysis);
  }, []);

  const connectWebSocket = useCallback((url: string) => {
    wsClient.connect(url);
  }, []);

  const disconnectWebSocket = useCallback(() => {
    wsClient.disconnect();
  }, []);

  const value: AppContextType = {
    ...state,
    setCurrentAnalysis,
    addPersonaResponse,
    setPersonaResponses,
    setSynthesis,
    setIsAnalyzing,
    setError,
    loadHistory,
    loadSamples,
    clearHistory,
    resetAnalysis,
    startAnalysis,
    connectWebSocket,
    disconnectWebSocket
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppState must be used within AppProvider');
  }
  return context;
}

// Export for testing
export { hasPersistedState };
