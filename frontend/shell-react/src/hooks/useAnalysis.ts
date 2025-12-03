import { useCallback, useRef, useEffect } from 'react';
import { useAppState } from '../context/AppContext';
import { apiClient } from '../services/api';
import { useWebSocketConnection } from './useWebSocketConnection';

/**
 * Custom hook for managing code analysis workflow
 */
export function useAnalysis() {
  const {
    sessionId,
    currentAnalysis,
    personaResponses,
    synthesis,
    isAnalyzing,
    error,
    startAnalysis: startAnalysisState,
    resetAnalysis,
    setError,
    setSynthesis,
    addPersonaResponse,
    setIsAnalyzing,
    wsConnectionState
  } = useAppState();

  const { connect: connectWebSocket } = useWebSocketConnection();
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastAnalysisIdRef = useRef<string | null>(null);

  /**
   * Start polling for analysis results (fallback when WebSocket disconnects)
   */
  const startPolling = useCallback((analysisId: string) => {
    // Clear any existing polling interval
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    console.log('Starting polling fallback for analysis:', analysisId);

    // Poll every 3 seconds
    pollingIntervalRef.current = setInterval(async () => {
      try {
        const analysis = await apiClient.getAnalysisDetail(Number(analysisId), sessionId);
        
        // Update state with polled data
        if (analysis.persona_responses) {
          // Add any new persona responses
          const existingIds = new Set(personaResponses.map(p => p.persona));
          analysis.persona_responses?.forEach((response: any) => {
            if (!existingIds.has(response.persona)) {
              addPersonaResponse(response);
            }
          });
        }

        if (analysis.synthesis && !synthesis) {
          setSynthesis(analysis.synthesis);
        }

        // Stop polling if analysis is complete or errored
        if (analysis.status === 'complete' || analysis.status === 'error') {
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setIsAnalyzing(false);
          
          if (analysis.status === 'error') {
            setError(analysis.error_message || 'Analysis failed');
          }
        }
      } catch (err) {
        console.error('Polling error:', err);
        // Continue polling on error, but log it
      }
    }, 3000);
  }, [sessionId, personaResponses, synthesis, addPersonaResponse, setSynthesis, setIsAnalyzing, setError]);

  /**
   * Stop polling
   */
  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
      console.log('Stopped polling fallback');
    }
  }, []);

  /**
   * Start a new code analysis
   */
  const startAnalysis = useCallback(async (
    code: string,
    filename: string,
    language: string
  ) => {
    try {
      // Create analysis object with queued status
      const analysis = {
        id: `analysis-${Date.now()}`,
        sessionId,
        filename,
        language,
        status: 'queued' as const,
        createdAt: new Date().toISOString()
      };

      // Update state
      startAnalysisState(analysis);

      // Call API to start analysis (expects 202 response)
      const response = await apiClient.analyze({
        sessionId,
        code,
        filename,
        language
      });

      // Store analysis ID for polling fallback
      lastAnalysisIdRef.current = response.analysisId;

      // Update analysis with actual ID from server
      const updatedAnalysis = {
        ...analysis,
        id: response.analysisId,
        status: response.status as 'queued' | 'processing'
      };
      startAnalysisState(updatedAnalysis);

      // Connect to WebSocket for real-time updates
      if (response.websocketUrl) {
        connectWebSocket(response.websocketUrl);
      }

      return response;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Analysis failed';
      setError(errorMessage);
      throw err;
    }
  }, [sessionId, startAnalysisState, connectWebSocket, setError]);

  /**
   * Start analysis with a sample code
   */
  const startSampleAnalysis = useCallback(async (
    sampleId: string | number,
    filename: string,
    language: string
  ) => {
    try {
      // Create analysis object with queued status
      const analysis = {
        id: `analysis-${Date.now()}`,
        sessionId,
        filename,
        language,
        status: 'queued' as const,
        createdAt: new Date().toISOString()
      };

      // Update state
      startAnalysisState(analysis);

      // Call API with sample ID (convert to string for API, expects 202 response)
      const response = await apiClient.analyze({
        sessionId,
        sampleId: String(sampleId),
        filename,
        language
      });

      // Store analysis ID for polling fallback
      lastAnalysisIdRef.current = response.analysisId;

      // Update analysis with actual ID from server
      const updatedAnalysis = {
        ...analysis,
        id: response.analysisId,
        status: response.status as 'queued' | 'processing'
      };
      startAnalysisState(updatedAnalysis);

      // Connect to WebSocket for real-time updates
      if (response.websocketUrl) {
        connectWebSocket(response.websocketUrl);
      }

      return response;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Analysis failed';
      setError(errorMessage);
      throw err;
    }
  }, [sessionId, startAnalysisState, connectWebSocket, setError]);

  /**
   * Cancel current analysis
   */
  const cancelAnalysis = useCallback(() => {
    stopPolling();
    resetAnalysis();
  }, [resetAnalysis, stopPolling]);

  /**
   * Check if analysis is complete
   */
  const isComplete = useCallback(() => {
    return !isAnalyzing && synthesis !== null;
  }, [isAnalyzing, synthesis]);

  /**
   * Get analysis progress (0-100)
   */
  const getProgress = useCallback(() => {
    if (!isAnalyzing) return 0;
    if (synthesis) return 100;
    
    // Estimate progress based on persona responses
    // Assuming 3 personas + synthesis = 4 steps
    const totalSteps = 4;
    const completedSteps = personaResponses.length;
    return Math.round((completedSteps / totalSteps) * 100);
  }, [isAnalyzing, synthesis, personaResponses]);

  // Monitor WebSocket connection state and start polling fallback if disconnected
  useEffect(() => {
    if (isAnalyzing && lastAnalysisIdRef.current) {
      // If WebSocket is disconnected or failed, start polling
      if (wsConnectionState === 'disconnected' || wsConnectionState === 'failed') {
        console.log('WebSocket disconnected, starting polling fallback');
        startPolling(lastAnalysisIdRef.current);
      } else if (wsConnectionState === 'connected') {
        // If WebSocket reconnects, stop polling
        stopPolling();
      }
    }
  }, [wsConnectionState, isAnalyzing, startPolling, stopPolling]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  return {
    // State
    currentAnalysis,
    personaResponses,
    synthesis,
    isAnalyzing,
    error,
    
    // Actions
    startAnalysis,
    startSampleAnalysis,
    cancelAnalysis,
    resetAnalysis,
    
    // Computed
    isComplete: isComplete(),
    progress: getProgress()
  };
}
