import { useEffect, useCallback } from 'react';
import { useAppState } from '../context/AppContext';
import { wsClient } from '../services/websocket';
import { WebSocketMessage } from '../types';

/**
 * Custom hook for managing WebSocket connections and handling messages
 */
export function useWebSocketConnection() {
  const {
    addPersonaResponse,
    setSynthesis,
    setIsAnalyzing,
    setError,
    wsConnectionState
  } = useAppState();

  // Handle WebSocket messages
  useEffect(() => {
    const unsubscribe = wsClient.onMessage((message: WebSocketMessage) => {
      console.log('WebSocket message received:', message.type);

      switch (message.type) {
        case 'analysis_queued':
          console.log('Analysis queued:', message.data.message);
          // Analysis is queued, keep analyzing state active
          setIsAnalyzing(true);
          break;

        case 'progress':
          // Handle progress updates
          if (message.data.message) {
            console.log('Progress:', message.data.message);
          }
          break;

        case 'polyglot_insight':
          // Handle polyglot service insights
          if (message.data.polyglotInsight) {
            console.log('Polyglot insight from:', message.data.polyglotInsight.service);
            // These insights are collected by the orchestrator and included in persona responses
            // We don't need to display them separately in the UI
          }
          break;

        case 'persona_response':
          if (message.data.persona) {
            console.log('Persona response:', message.data.persona.persona);
            addPersonaResponse(message.data.persona);
          }
          break;

        case 'synthesis':
          if (message.data.synthesis) {
            console.log('Synthesis received');
            setSynthesis(message.data.synthesis);
          }
          break;

        case 'complete':
          console.log('Analysis complete');
          setIsAnalyzing(false);
          // Disconnect after completion
          setTimeout(() => {
            wsClient.disconnect();
          }, 1000);
          break;

        case 'error':
          console.error('Analysis error:', message.data.error);
          setError(message.data.error || 'Analysis failed');
          setIsAnalyzing(false);
          wsClient.disconnect();
          break;

        default:
          console.warn('Unknown message type:', message.type);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [addPersonaResponse, setSynthesis, setIsAnalyzing, setError]);

  // Connect to WebSocket
  const connect = useCallback((url: string) => {
    console.log('Connecting to WebSocket:', url);
    wsClient.connect(url);
  }, []);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    console.log('Disconnecting from WebSocket');
    wsClient.disconnect();
  }, []);

  // Send message through WebSocket
  const send = useCallback((data: any) => {
    if (wsClient.isConnected()) {
      wsClient.send(data);
    } else {
      console.warn('Cannot send message: WebSocket not connected');
    }
  }, []);

  return {
    connect,
    disconnect,
    send,
    isConnected: wsClient.isConnected(),
    connectionState: wsConnectionState
  };
}
