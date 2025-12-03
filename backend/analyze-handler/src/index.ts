/**
 * API Handler Lambda for analysis requests
 * Publishes to SNS for async processing
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { WebSocketService } from './websocket';
import { AnalysisRequest, SNSMessage } from './types';

const snsClient = new SNSClient({});

// CORS headers
const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

/**
 * Main Lambda handler
 */
export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  console.log('Received event:', JSON.stringify(event, null, 2));

  // Handle OPTIONS request
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  try {
    // Parse request body
    if (!event.body) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing request body' })
      };
    }

    const request: AnalysisRequest = JSON.parse(event.body);

    // Validate request
    if (!request.sessionId || !request.filename || !request.language) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Missing required fields: sessionId, filename, language'
        })
      };
    }

    if (!request.code && !request.sampleId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Either code or sampleId must be provided'
        })
      };
    }

    // Get environment variables
    const topicArn = process.env.SNS_TOPIC_ARN;
    if (!topicArn) {
      throw new Error('SNS_TOPIC_ARN environment variable not set');
    }

    const wsEndpoint = process.env.WEBSOCKET_API_ENDPOINT || '';

    // Initialize WebSocket service
    const websocket = new WebSocketService(wsEndpoint);

    // Send initial queued message via WebSocket
    try {
      await websocket.sendMessageToSession(request.sessionId, {
        type: 'analysis_queued',
        data: {
          message: 'Analysis queued for processing',
          sessionId: request.sessionId
        }
      });
      console.log('Sent analysis_queued message to session:', request.sessionId);
    } catch (wsError) {
      // Log but don't fail - WebSocket might not be connected yet
      console.warn('Failed to send WebSocket message:', wsError);
    }

    // Prepare SNS message
    const snsMessage: SNSMessage = {
      sessionId: request.sessionId,
      code: request.code,
      sampleId: request.sampleId,
      filename: request.filename,
      language: request.language,
      timestamp: new Date().toISOString()
    };

    // Publish to SNS
    try {
      const publishCommand = new PublishCommand({
        TopicArn: topicArn,
        Message: JSON.stringify(snsMessage),
        Subject: `Analysis Request - ${request.sessionId}`,
        MessageAttributes: {
          sessionId: {
            DataType: 'String',
            StringValue: request.sessionId
          },
          language: {
            DataType: 'String',
            StringValue: request.language
          }
        }
      });

      const result = await snsClient.send(publishCommand);
      console.log('Published to SNS:', result.MessageId);
    } catch (snsError) {
      console.error('Failed to publish to SNS:', snsError);

      // Send error via WebSocket
      try {
        await websocket.sendMessageToSession(request.sessionId, {
          type: 'error',
          data: {
            error: 'Failed to queue analysis',
            message: snsError instanceof Error ? snsError.message : 'Unknown error'
          }
        });
      } catch (wsError) {
        console.error('Failed to send error via WebSocket:', wsError);
      }

      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          error: 'Failed to queue analysis',
          message: snsError instanceof Error ? snsError.message : 'Unknown error'
        })
      };
    }

    // Build WebSocket URL for client
    const wsUrl = wsEndpoint.replace('https://', 'wss://');
    const websocketUrl = `${wsUrl}?sessionId=${request.sessionId}`;

    // Return 202 Accepted immediately
    return {
      statusCode: 202,
      headers,
      body: JSON.stringify({
        status: 'queued',
        sessionId: request.sessionId,
        message: 'Analysis queued for processing',
        websocketUrl
      })
    };
  } catch (error) {
    console.error('Handler error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}
