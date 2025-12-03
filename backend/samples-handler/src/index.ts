/**
 * Lambda handler for sample codes
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { Database, createDatabaseFromSecrets } from '@frankenstein/database';

let db: Database | null = null;
let dbPromise: Promise<Database> | null = null;

/**
 * Get or create database instance
 */
async function getDatabase(): Promise<Database> {
  if (db) {
    return db;
  }
  
  // Prevent multiple simultaneous initialization attempts
  if (!dbPromise) {
    dbPromise = createDatabaseFromSecrets().then((database: Database) => {
      db = database;
      return database;
    });
  }
  
  return await dbPromise;
}

/**
 * Main Lambda handler
 */
export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  console.log('Samples handler invoked:', JSON.stringify(event, null, 2));

  // CORS headers
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  // Handle OPTIONS request
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  // Only accept GET requests
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed. Use GET.' })
    };
  }

  try {
    const database = await getDatabase();
    
    // Get query parameters
    const language = event.queryStringParameters?.language;
    const issueType = event.queryStringParameters?.issue_type;

    let samples;

    if (language) {
      samples = await database.sampleCodes.findByLanguage(language);
    } else if (issueType) {
      samples = await database.sampleCodes.findByIssueType(issueType);
    } else {
      samples = await database.sampleCodes.findAll();
    }

    // Format response - don't include full code content in list
    const formattedSamples = samples.map(sample => ({
      id: sample.id,
      title: sample.title,
      description: sample.description,
      language: sample.language,
      issue_type: sample.issue_type,
      // Include code content for samples (they're meant to be used)
      code_content: sample.code_content,
      expected_issues: sample.expected_issues
    }));

    console.log(`Returning ${formattedSamples.length} samples`);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(formattedSamples)
    };
  } catch (error) {
    console.error('Samples handler error:', error);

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
 * Get sample by ID handler
 */
export async function getSampleByIdHandler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  };

  try {
    const sampleId = event.pathParameters?.id;
    if (!sampleId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing sample ID' })
      };
    }

    const database = await getDatabase();
    const sample = await database.sampleCodes.findById(parseInt(sampleId));

    if (!sample) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Sample not found' })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        id: sample.id,
        title: sample.title,
        description: sample.description,
        language: sample.language,
        issue_type: sample.issue_type,
        code_content: sample.code_content,
        expected_issues: sample.expected_issues
      })
    };
  } catch (error) {
    console.error('Get sample error:', error);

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
