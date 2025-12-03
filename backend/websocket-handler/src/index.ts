/**
 * WebSocket Lambda handlers for connection management
 */

import { APIGatewayProxyWebsocketEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { ConnectionManager } from './connection-manager';

const CONNECTIONS_TABLE = process.env.CONNECTIONS_TABLE || '';
const connectionManager = new ConnectionManager(CONNECTIONS_TABLE);

/**
 * Handle WebSocket $connect route
 */
export async function connectHandler(
  event: APIGatewayProxyWebsocketEventV2
): Promise<APIGatewayProxyResultV2> {
  console.log('Connect event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;
  const sessionId = event.queryStringParameters?.sessionId || 'anonymous';

  try {
    await connectionManager.addConnection(connectionId, sessionId);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Connected successfully' })
    };
  } catch (error) {
    console.error('Connect error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Failed to connect',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}

/**
 * Handle WebSocket $disconnect route
 */
export async function disconnectHandler(
  event: APIGatewayProxyWebsocketEventV2
): Promise<APIGatewayProxyResultV2> {
  console.log('Disconnect event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;

  try {
    await connectionManager.removeConnection(connectionId);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Disconnected successfully' })
    };
  } catch (error) {
    console.error('Disconnect error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Failed to disconnect',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}

/**
 * Handle WebSocket $default route (for incoming messages)
 */
export async function defaultHandler(
  event: APIGatewayProxyWebsocketEventV2
): Promise<APIGatewayProxyResultV2> {
  console.log('Default route event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;

  try {
    // Parse message
    const body = event.body ? JSON.parse(event.body) : {};
    console.log('Received message:', body);

    // Handle different message types
    switch (body.action) {
      case 'ping':
        // Keep-alive ping
        await connectionManager.updateConnectionTTL(connectionId);
        return {
          statusCode: 200,
          body: JSON.stringify({ type: 'pong' })
        };

      default:
        console.log('Unknown action:', body.action);
        return {
          statusCode: 200,
          body: JSON.stringify({ message: 'Message received' })
        };
    }
  } catch (error) {
    console.error('Default handler error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Failed to process message',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}
