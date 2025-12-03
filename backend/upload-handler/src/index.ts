/**
 * Lambda handler for file uploads
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { FileValidator } from './validator';
import { S3Uploader } from './s3-uploader';
import { ErrorResponse } from './types';

/**
 * Parse multipart form data
 */
function parseMultipartFormData(body: string, boundary: string): Map<string, { filename?: string; contentType?: string; data: Buffer }> {
  const parts = new Map();
  const boundaryStr = `--${boundary}`;
  const sections = body.split(boundaryStr).filter(s => s.trim() && !s.startsWith('--'));

  for (const section of sections) {
    const [headerPart, ...dataParts] = section.split('\r\n\r\n');
    if (!headerPart) continue;

    const headers = headerPart.split('\r\n');
    let name = '';
    let filename: string | undefined;
    let contentType: string | undefined;

    for (const header of headers) {
      const nameMatch = header.match(/name="([^"]+)"/);
      if (nameMatch) name = nameMatch[1];

      const filenameMatch = header.match(/filename="([^"]+)"/);
      if (filenameMatch) filename = filenameMatch[1];

      const contentTypeMatch = header.match(/Content-Type:\s*(.+)/i);
      if (contentTypeMatch) contentType = contentTypeMatch[1].trim();
    }

    if (name) {
      const data = dataParts.join('\r\n\r\n').replace(/\r\n$/, '');
      parts.set(name, {
        filename,
        contentType,
        data: Buffer.from(data, 'binary')
      });
    }
  }

  return parts;
}

/**
 * Main Lambda handler
 */
export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  console.log('Upload handler invoked', {
    path: event.path,
    method: event.httpMethod,
    contentType: event.headers['content-type'] || event.headers['Content-Type']
  });

  // CORS headers
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Session-Id'
  };

  // Handle OPTIONS request for CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  // Only accept POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        error: 'Method not allowed. Use POST.'
      } as ErrorResponse)
    };
  }

  try {
    if (!event.body) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Request body is required'
        } as ErrorResponse)
      };
    }

    const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';
    
    // Handle multipart/form-data
    if (contentType.includes('multipart/form-data')) {
      const boundaryMatch = contentType.match(/boundary=(.+)$/);
      if (!boundaryMatch) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            error: 'Missing boundary in multipart/form-data'
          } as ErrorResponse)
        };
      }

      const boundary = boundaryMatch[1];
      const body = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('binary') : event.body;
      const parts = parseMultipartFormData(body, boundary);

      const filePart = parts.get('file');
      if (!filePart || !filePart.filename) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            error: 'No file uploaded'
          } as ErrorResponse)
        };
      }

      const filename = filePart.filename;
      const fileContent = filePart.data;
      const fileSize = fileContent.length;
      const fileContentType = filePart.contentType || 'application/octet-stream';

      // Validate file
      const validationErrors = FileValidator.validate(
        filename,
        fileContentType,
        fileSize,
        fileContent.toString('utf-8')
      );

      if (validationErrors.length > 0) {
        console.warn('Validation failed', { errors: validationErrors });
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            error: 'Validation failed',
            details: validationErrors
          } as ErrorResponse)
        };
      }

      // Detect language
      const language = FileValidator.detectLanguage(filename);

      // Upload to S3
      const uploader = new S3Uploader();
      const uploadResult = await uploader.uploadFile(
        filename,
        fileContent,
        fileContentType
      );

      console.log('Upload successful', {
        fileId: uploadResult.fileId,
        filename,
        fileSize,
        language
      });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          fileUrl: uploadResult.s3Url,
          fileId: uploadResult.fileId,
          filename,
          language,
          fileSize
        })
      };
    }

    // Handle JSON body (base64 encoded content)
    const request = JSON.parse(event.body);
    
    if (!request.fileContent || !request.filename) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Missing fileContent or filename'
        } as ErrorResponse)
      };
    }

    // Decode base64 content
    const fileContent = Buffer.from(request.fileContent, 'base64');
    const fileSize = fileContent.length;
    const contentTypeFromRequest = request.contentType || 'application/octet-stream';

    // Validate file
    const validationErrors = FileValidator.validate(
      request.filename,
      contentTypeFromRequest,
      fileSize,
      fileContent.toString('utf-8')
    );

    if (validationErrors.length > 0) {
      console.warn('Validation failed', { errors: validationErrors });
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Validation failed',
          details: validationErrors
        } as ErrorResponse)
      };
    }

    // Detect language
    const language = request.language || FileValidator.detectLanguage(request.filename);

    // Upload to S3
    const uploader = new S3Uploader();
    const uploadResult = await uploader.uploadFile(
      request.filename,
      fileContent,
      contentTypeFromRequest
    );

    console.log('Upload successful', {
      fileId: uploadResult.fileId,
      filename: request.filename,
      fileSize,
      language
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        fileUrl: uploadResult.s3Url,
        fileId: uploadResult.fileId,
        filename: request.filename,
        language,
        fileSize
      })
    };
  } catch (error) {
    console.error('Upload handler error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      } as ErrorResponse)
    };
  }
}
