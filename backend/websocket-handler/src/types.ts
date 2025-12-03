/**
 * Type definitions for WebSocket handler
 */

export interface ConnectionRecord {
  connectionId: string;
  sessionId: string;
  connectedAt: string;
  ttl: number;
}

export interface WebSocketEvent {
  requestContext: {
    connectionId: string;
    routeKey: string;
    eventType: string;
    domainName: string;
    stage: string;
  };
  queryStringParameters?: {
    sessionId?: string;
  };
  body?: string;
}

export interface WebSocketResponse {
  statusCode: number;
  body?: string;
}
