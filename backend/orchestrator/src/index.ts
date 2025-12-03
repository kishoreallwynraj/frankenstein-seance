/**
 * Lambda handler for analysis orchestration
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { Orchestrator } from './orchestrator';
import { WebSocketService } from './services/websocket';
import { AnalysisRequest, DatabaseConfig, PolyglotServiceConfig, SNSEvent, SNSMessage } from './types';

const POLYGLOT_CONFIG: PolyglotServiceConfig = {
  pythonServiceUrl: process.env.PYTHON_SERVICE_URL || 'http://localhost:8001',
  nodejsServiceUrl: process.env.NODEJS_SERVICE_URL || 'http://localhost:8002',
  rustServiceUrl: process.env.RUST_SERVICE_URL || 'http://localhost:8003'
};

// Cache database config
let cachedDbConfig: DatabaseConfig | null = null;

/**
 * Get database configuration from Secrets Manager
 */
async function getDatabaseConfig(): Promise<DatabaseConfig> {
  if (cachedDbConfig) {
    return cachedDbConfig;
  }

  const secretArn = process.env.DB_SECRET_ARN;
  if (!secretArn) {
    throw new Error('DB_SECRET_ARN environment variable not set');
  }

  const client = new SecretsManagerClient({});
  const command = new GetSecretValueCommand({ SecretId: secretArn });

  try {
    const response = await client.send(command);
    if (!response.SecretString) {
      throw new Error('Secret value is empty');
    }

    const secret = JSON.parse(response.SecretString);

    // Log secret structure (without password) for debugging
    console.log('Secret structure:', { ...secret, password: '***' });

    cachedDbConfig = {
      host: secret.host,
      port: secret.port || 5432,
      database: secret.dbname || secret.database,
      user: secret.username || secret.user,
      password: secret.password,
      ssl: {
        rejectUnauthorized: false // RDS uses self-signed certificates
      }
    };

    console.log('Database config created:', { ...cachedDbConfig, password: '***' });

    return cachedDbConfig;
  } catch (error) {
    console.error('Failed to fetch database credentials:', error);
    throw error;
  }
}

/**
 * Main Lambda handler
 */
export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  console.log('Received event:', JSON.stringify(event, null, 2));

  // CORS headers
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
  };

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

    // Get database config
    const dbConfig = await getDatabaseConfig();

    // Get code content
    let code = request.code || '';
    if (request.sampleId && !code) {
      // Log sampleId for debugging
      console.log('Received sampleId:', request.sampleId, 'Type:', typeof request.sampleId);

      // Map string IDs from metadata.json to database integer IDs
      const sampleIdMap: Record<string, number> = {
        'memory-leak': 1,
        'sql-injection': 2,
        'performance-issue': 3,
        'code-smell': 4,
        'legacy-code': 5
      };

      // Parse and validate sampleId - handle both string and numeric IDs
      let sampleIdNum: number;
      if (typeof request.sampleId === 'string') {
        // Check if it's a string ID that needs mapping
        if (sampleIdMap[request.sampleId]) {
          sampleIdNum = sampleIdMap[request.sampleId];
          console.log(`Mapped string ID "${request.sampleId}" to ${sampleIdNum}`);
        } else {
          // Try parsing as integer
          sampleIdNum = parseInt(request.sampleId, 10);
        }
      } else {
        sampleIdNum = request.sampleId;
      }

      if (isNaN(sampleIdNum)) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            error: 'Invalid sampleId',
            received: request.sampleId,
            message: 'sampleId must be a valid integer or one of: memory-leak, sql-injection, performance-issue, code-smell, legacy-code'
          })
        };
      }

      // Fetch sample code from database
      const orchestrator = new Orchestrator(dbConfig, POLYGLOT_CONFIG);
      const sample = await orchestrator.getSampleCode(sampleIdNum);
      await orchestrator.close();

      if (!sample) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Sample code not found' })
        };
      }

      code = sample.code_content;
    }

    // Initialize orchestrator
    const orchestrator = new Orchestrator(dbConfig, POLYGLOT_CONFIG);

    // Initialize WebSocket service
    const wsEndpoint = process.env.WEBSOCKET_API_ENDPOINT || '';
    const websocket = new WebSocketService(wsEndpoint);

    // Build WebSocket URL for client
    const wsUrl = wsEndpoint.replace('https://', 'wss://');
    const websocketUrl = `${wsUrl}?sessionId=${request.sessionId}`;

    // TEMPORARY FIX: Wait for analysis to complete
    // This keeps the Lambda alive but limits us to 15-minute timeout
    // TODO: Implement SNS-based async invocation for production
    try {
      console.log('Starting analysis (synchronous mode)...');
      const result = await orchestrator.analyze(request, code, websocket);
      await orchestrator.close();
      console.log('Analysis completed successfully');

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          analysisId: result.analysisId,
          status: 'complete',
          websocketUrl,
          message: 'Analysis completed successfully'
        })
      };
    } catch (analysisError) {
      console.error('Analysis error:', analysisError);
      await websocket.sendMessageToSession(request.sessionId, {
        type: 'error',
        data: { error: analysisError instanceof Error ? analysisError.message : 'Analysis failed' }
      });
      await orchestrator.close();

      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          error: 'Analysis failed',
          message: analysisError instanceof Error ? analysisError.message : 'Unknown error',
          websocketUrl
        })
      };
    }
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

/**
 * SNS event handler for async analysis processing
 */
export async function snsHandler(event: SNSEvent): Promise<void> {
  console.log('Received SNS event:', JSON.stringify(event, null, 2));

  try {
    // Process each SNS record (typically just one)
    for (const record of event.Records) {
      try {
        // Parse SNS message
        const message: SNSMessage = JSON.parse(record.Sns.Message);
        console.log('Parsed SNS message:', JSON.stringify(message, null, 2));

        // Validate required fields
        if (!message.sessionId || !message.filename || !message.language) {
          throw new Error(
            `Invalid SNS message: missing required fields (sessionId, filename, or language)`
          );
        }

        if (!message.code && !message.sampleId) {
          throw new Error(
            'Invalid SNS message: either code or sampleId must be provided'
          );
        }

        // Convert SNS message to AnalysisRequest
        const request: AnalysisRequest = {
          sessionId: message.sessionId,
          code: message.code,
          sampleId: message.sampleId?.toString(),
          filename: message.filename,
          language: message.language
        };

        // Get database config
        const dbConfig = await getDatabaseConfig();

        // Get code content if sampleId is provided
        let code = request.code || '';
        if (request.sampleId && !code) {
          console.log('Fetching sample code for sampleId:', request.sampleId);

          // Map string IDs from metadata.json to database integer IDs
          const sampleIdMap: Record<string, number> = {
            'memory-leak': 1,
            'sql-injection': 2,
            'performance-issue': 3,
            'code-smell': 4,
            'legacy-code': 5
          };

          // Parse and validate sampleId
          let sampleIdNum: number;
          if (typeof request.sampleId === 'string') {
            if (sampleIdMap[request.sampleId]) {
              sampleIdNum = sampleIdMap[request.sampleId];
              console.log(`Mapped string ID "${request.sampleId}" to ${sampleIdNum}`);
            } else {
              sampleIdNum = parseInt(request.sampleId, 10);
            }
          } else {
            sampleIdNum = request.sampleId;
          }

          if (isNaN(sampleIdNum)) {
            throw new Error(
              `Invalid sampleId: ${request.sampleId}. Must be a valid integer or one of: memory-leak, sql-injection, performance-issue, code-smell, legacy-code`
            );
          }

          // Fetch sample code from database
          const orchestrator = new Orchestrator(dbConfig, POLYGLOT_CONFIG);
          const sample = await orchestrator.getSampleCode(sampleIdNum);
          await orchestrator.close();

          if (!sample) {
            throw new Error(`Sample code not found for sampleId: ${sampleIdNum}`);
          }

          code = sample.code_content;
        }

        // Initialize orchestrator
        const orchestrator = new Orchestrator(dbConfig, POLYGLOT_CONFIG);

        // Initialize WebSocket service
        const wsEndpoint = process.env.WEBSOCKET_API_ENDPOINT || '';
        const websocket = new WebSocketService(wsEndpoint);

        // Send initial queued message
        await websocket.sendMessageToSession(request.sessionId, {
          type: 'progress',
          data: { message: 'Analysis started from queue...' }
        });

        // Run analysis (existing logic)
        console.log('Starting analysis for session:', request.sessionId);
        const result = await orchestrator.analyze(request, code, websocket);
        await orchestrator.close();
        console.log('Analysis completed successfully for session:', request.sessionId);

        // Send completion message
        await websocket.sendMessageToSession(request.sessionId, {
          type: 'complete',
          data: { 
            analysisId: result.analysisId,
            message: 'Analysis completed successfully'
          }
        });

      } catch (recordError) {
        console.error('Error processing SNS record:', recordError);
        
        // Try to extract sessionId for error notification
        try {
          const message: SNSMessage = JSON.parse(record.Sns.Message);
          if (message.sessionId) {
            const wsEndpoint = process.env.WEBSOCKET_API_ENDPOINT || '';
            const websocket = new WebSocketService(wsEndpoint);
            await websocket.sendMessageToSession(message.sessionId, {
              type: 'error',
              data: { 
                error: recordError instanceof Error ? recordError.message : 'Analysis failed'
              }
            });
          }
        } catch (notifyError) {
          console.error('Failed to send error notification:', notifyError);
        }

        // Re-throw to send message to DLQ
        throw recordError;
      }
    }
  } catch (error) {
    console.error('SNS handler error:', error);
    throw error; // Let Lambda retry or send to DLQ
  }
}

/**
 * Get analysis by ID handler
 */
export async function getAnalysisHandler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  };

  try {
    const analysisId = event.pathParameters?.id;
    if (!analysisId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing analysis ID' })
      };
    }

    const dbConfig = await getDatabaseConfig();
    const orchestrator = new Orchestrator(dbConfig, POLYGLOT_CONFIG);
    const result = await orchestrator.getAnalysis(analysisId);
    await orchestrator.close();

    if (!result) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Analysis not found' })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(result)
    };
  } catch (error) {
    console.error('Get analysis error:', error);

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

/**
 * Get history handler
 */
export async function getHistoryHandler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  };

  try {
    const sessionId = event.queryStringParameters?.sessionId;
    if (!sessionId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing sessionId parameter' })
      };
    }

    const limit = parseInt(event.queryStringParameters?.limit || '10');

    const dbConfig = await getDatabaseConfig();
    const orchestrator = new Orchestrator(dbConfig, POLYGLOT_CONFIG);
    const history = await orchestrator.getHistory(sessionId, limit);
    await orchestrator.close();

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ analyses: history })
    };
  } catch (error) {
    console.error('Get history error:', error);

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
