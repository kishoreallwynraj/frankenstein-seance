import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DatabaseClient } from './database';
import { 
  HistoryResponse, 
  AnalysisDetailResponse, 
  ErrorResponse,
  HistoryItem 
} from './types';

const db = new DatabaseClient();

/**
 * Lambda handler for history operations
 */
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  console.log('History handler invoked:', JSON.stringify(event, null, 2));

  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,X-Session-Id',
    'Access-Control-Allow-Methods': 'GET,DELETE,OPTIONS'
  };

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  try {
    // Extract session ID from headers
    const sessionId = event.headers['X-Session-Id'] || event.headers['x-session-id'];
    
    if (!sessionId) {
      return createErrorResponse(400, 'Missing X-Session-Id header', headers);
    }

    const path = event.path;
    const method = event.httpMethod;

    // Route: GET /history - List analyses
    if (method === 'GET' && path === '/history') {
      return await handleGetHistory(sessionId, event.queryStringParameters || {}, headers);
    }

    // Route: GET /history/{id} - Get specific analysis
    if (method === 'GET' && path.startsWith('/history/')) {
      const id = parseInt(path.split('/')[2]);
      if (isNaN(id)) {
        return createErrorResponse(400, 'Invalid analysis ID', headers);
      }
      return await handleGetAnalysis(id, sessionId, headers);
    }

    // Route: DELETE /history - Clear all history
    if (method === 'DELETE' && path === '/history') {
      return await handleClearHistory(sessionId, headers);
    }

    return createErrorResponse(404, 'Not found', headers);

  } catch (error) {
    console.error('Handler error:', error);
    return createErrorResponse(
      500,
      'Internal server error',
      headers,
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}

/**
 * Handle GET /history - List analyses with pagination and filtering
 */
async function handleGetHistory(
  sessionId: string,
  queryParams: { [key: string]: string | undefined },
  headers: { [key: string]: string }
): Promise<APIGatewayProxyResult> {
  try {
    const page = parseInt(queryParams.page || '1');
    const pageSize = Math.min(parseInt(queryParams.pageSize || '10'), 50); // Max 50 per page
    const language = queryParams.language;
    const startDate = queryParams.startDate;
    const endDate = queryParams.endDate;

    // Validate pagination params
    if (page < 1 || pageSize < 1) {
      return createErrorResponse(400, 'Invalid pagination parameters', headers);
    }

    const { analyses, total } = await db.getAnalyses({
      sessionId,
      page,
      pageSize,
      language,
      startDate,
      endDate
    });

    // Format response - don't include full code content in list
    const historyItems: HistoryItem[] = analyses.map(analysis => {
      const issueCount = analysis.initial_analysis?.issues?.length || 0;
      const summary = analysis.synthesis?.summary || 
                     (analysis.status === 'error' ? analysis.error_message : 'Analysis in progress');

      return {
        id: analysis.id,
        filename: analysis.filename,
        language: analysis.language,
        status: analysis.status,
        created_at: analysis.created_at,
        issue_count: issueCount,
        summary: summary?.substring(0, 200) // Truncate summary
      };
    });

    const response: HistoryResponse = {
      analyses: historyItems,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(response)
    };

  } catch (error) {
    console.error('Get history error:', error);
    throw error;
  }
}

/**
 * Handle GET /history/{id} - Get specific analysis with full details
 */
async function handleGetAnalysis(
  id: number,
  sessionId: string,
  headers: { [key: string]: string }
): Promise<APIGatewayProxyResult> {
  try {
    const analysis = await db.getAnalysisById(id, sessionId);

    if (!analysis) {
      return createErrorResponse(404, 'Analysis not found', headers);
    }

    // Decrypt code content
    let decryptedCode = analysis.code_content;
    try {
      // Only decrypt if it looks like encrypted content (base64)
      if (analysis.code_content && /^[A-Za-z0-9+/=]+$/.test(analysis.code_content)) {
        decryptedCode = await db.decryptCode(analysis.code_content);
      }
    } catch (error) {
      console.error('Decryption error:', error);
      // Continue with encrypted content if decryption fails
    }

    const response: AnalysisDetailResponse = {
      id: analysis.id,
      filename: analysis.filename,
      language: analysis.language,
      code: decryptedCode,
      status: analysis.status,
      created_at: analysis.created_at,
      initial_analysis: analysis.initial_analysis,
      persona_responses: analysis.persona_responses,
      synthesis: analysis.synthesis,
      processing_time_ms: analysis.processing_time_ms,
      error_message: analysis.error_message
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(response)
    };

  } catch (error) {
    console.error('Get analysis error:', error);
    throw error;
  }
}

/**
 * Handle DELETE /history - Clear all history for session
 */
async function handleClearHistory(
  sessionId: string,
  headers: { [key: string]: string }
): Promise<APIGatewayProxyResult> {
  try {
    const deletedCount = await db.deleteAllAnalyses(sessionId);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: 'History cleared successfully',
        deletedCount
      })
    };

  } catch (error) {
    console.error('Clear history error:', error);
    throw error;
  }
}

/**
 * Create error response
 */
function createErrorResponse(
  statusCode: number,
  message: string,
  headers: { [key: string]: string },
  details?: string
): APIGatewayProxyResult {
  const errorResponse: ErrorResponse = {
    error: message,
    ...(details && { details })
  };

  return {
    statusCode,
    headers,
    body: JSON.stringify(errorResponse)
  };
}
