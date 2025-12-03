/**
 * Event Bus for complex inter-component communication
 * Provides a centralized pub/sub system for microfrontends
 */

type EventCallback = (data: any) => void;

class EventBus {
  private listeners: Map<string, EventCallback[]> = new Map();

  /**
   * Subscribe to an event
   * @param event Event name
   * @param callback Callback function
   * @returns Unsubscribe function
   */
  on(event: string, callback: EventCallback): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    
    const callbacks = this.listeners.get(event)!;
    callbacks.push(callback);

    // Return unsubscribe function
    return () => {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    };
  }

  /**
   * Subscribe to an event (one-time only)
   * @param event Event name
   * @param callback Callback function
   * @returns Unsubscribe function
   */
  once(event: string, callback: EventCallback): () => void {
    const wrappedCallback = (data: any) => {
      callback(data);
      unsubscribe();
    };

    const unsubscribe = this.on(event, wrappedCallback);
    return unsubscribe;
  }

  /**
   * Emit an event
   * @param event Event name
   * @param data Event data
   */
  emit(event: string, data?: any): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for "${event}":`, error);
        }
      });
    }
  }

  /**
   * Remove all listeners for an event
   * @param event Event name
   */
  off(event: string): void {
    this.listeners.delete(event);
  }

  /**
   * Remove all listeners
   */
  clear(): void {
    this.listeners.clear();
  }

  /**
   * Get number of listeners for an event
   * @param event Event name
   * @returns Number of listeners
   */
  listenerCount(event: string): number {
    return this.listeners.get(event)?.length || 0;
  }
}

// Singleton instance
export const eventBus = new EventBus();

// Event names for type safety
export const EventNames = {
  // Analysis events
  ANALYSIS_STARTED: 'analysis:started',
  ANALYSIS_PROGRESS: 'analysis:progress',
  ANALYSIS_COMPLETE: 'analysis:complete',
  ANALYSIS_ERROR: 'analysis:error',
  
  // Persona events
  PERSONA_RESPONSE: 'persona:response',
  PERSONA_CLICKED: 'persona:clicked',
  
  // Synthesis events
  SYNTHESIS_READY: 'synthesis:ready',
  
  // Upload events
  CODE_UPLOADED: 'code:uploaded',
  SAMPLE_SELECTED: 'sample:selected',
  
  // WebSocket events
  WS_CONNECTED: 'ws:connected',
  WS_DISCONNECTED: 'ws:disconnected',
  WS_ERROR: 'ws:error',
  WS_MESSAGE: 'ws:message',
  
  // UI events
  THEME_CHANGED: 'ui:theme_changed',
  ERROR_DISMISSED: 'ui:error_dismissed',
} as const;
