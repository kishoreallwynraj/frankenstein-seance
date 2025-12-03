import { WebSocketMessage } from '../types';
import { eventBus, EventNames } from './eventBus';

type MessageHandler = (message: WebSocketMessage) => void;
type ConnectionStateHandler = (state: ConnectionState) => void;

export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  FAILED = 'failed'
}

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private messageHandlers: MessageHandler[] = [];
  private stateHandlers: ConnectionStateHandler[] = [];
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private currentUrl: string | null = null;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private shouldReconnect = true;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private lastMessageTime: number = Date.now();

  connect(url: string): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    this.currentUrl = url;
    this.shouldReconnect = true;
    this.updateConnectionState(ConnectionState.CONNECTING);

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        this.updateConnectionState(ConnectionState.CONNECTED);
        this.startHeartbeat();
        eventBus.emit(EventNames.WS_CONNECTED);
      };

      this.ws.onmessage = (event) => {
        this.lastMessageTime = Date.now();
        
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          
          // Emit to event bus
          eventBus.emit(EventNames.WS_MESSAGE, message);
          
          // Call registered handlers
          this.messageHandlers.forEach(handler => handler(message));
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        eventBus.emit(EventNames.WS_ERROR, error);
      };

      this.ws.onclose = (event) => {
        console.log('WebSocket disconnected', event.code, event.reason);
        this.stopHeartbeat();
        this.updateConnectionState(ConnectionState.DISCONNECTED);
        eventBus.emit(EventNames.WS_DISCONNECTED);
        
        if (this.shouldReconnect) {
          this.attemptReconnect();
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      this.updateConnectionState(ConnectionState.FAILED);
      eventBus.emit(EventNames.WS_ERROR, error);
    }
  }

  private attemptReconnect(): void {
    if (!this.currentUrl || !this.shouldReconnect) {
      return;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.updateConnectionState(ConnectionState.FAILED);
      return;
    }

    this.reconnectAttempts++;
    this.updateConnectionState(ConnectionState.RECONNECTING);
    
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      if (this.shouldReconnect && this.currentUrl) {
        this.connect(this.currentUrl);
      }
    }, delay);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    
    // Check connection every 30 seconds
    this.heartbeatInterval = setInterval(() => {
      const timeSinceLastMessage = Date.now() - this.lastMessageTime;
      
      // If no message in 60 seconds, consider connection stale
      if (timeSinceLastMessage > 60000) {
        console.warn('WebSocket connection appears stale, reconnecting...');
        this.disconnect();
        if (this.currentUrl) {
          this.connect(this.currentUrl);
        }
      }
    }, 30000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private updateConnectionState(state: ConnectionState): void {
    this.connectionState = state;
    this.stateHandlers.forEach(handler => handler(state));
  }

  onMessage(handler: MessageHandler): () => void {
    this.messageHandlers.push(handler);
    
    // Return unsubscribe function
    return () => {
      this.messageHandlers = this.messageHandlers.filter(h => h !== handler);
    };
  }

  onConnectionStateChange(handler: ConnectionStateHandler): () => void {
    this.stateHandlers.push(handler);
    
    // Immediately call with current state
    handler(this.connectionState);
    
    // Return unsubscribe function
    return () => {
      this.stateHandlers = this.stateHandlers.filter(h => h !== handler);
    };
  }

  disconnect(): void {
    this.shouldReconnect = false;
    this.stopHeartbeat();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    // Don't clear handlers - they should persist across reconnections
    // this.messageHandlers = [];
    // this.stateHandlers = [];
    this.reconnectAttempts = 0;
    this.currentUrl = null;
    this.updateConnectionState(ConnectionState.DISCONNECTED);
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  send(data: any): void {
    if (this.isConnected() && this.ws) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn('Cannot send message: WebSocket not connected');
    }
  }
}

export const wsClient = new WebSocketClient();
