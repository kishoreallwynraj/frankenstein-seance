/**
 * Tests for Lambda handler
 */

import { APIGatewayProxyEvent } from 'aws-lambda';
import { handler } from './index';
import { S3Uploader } from './s3-uploader';

// Mock S3Uploader
jest.mock('./s3-uploader');

describe('Lambda Handler', () => {
  let mockUploadFile: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock S3Uploader.uploadFile
    mockUploadFile = jest.fn().mockResolvedValue({
      fileId: 'test-file-id',
      s3Key: 'uploads/2024-01-01/test-file-id/test.py',
      s3Url: 's3://test-bucket/uploads/2024-01-01/test-file-id/test.py'
    });

    (S3Uploader as jest.MockedClass<typeof S3Uploader>).prototype.uploadFile = mockUploadFile;
  });

  const createEvent = (overrides: Partial<APIGatewayProxyEvent> = {}): APIGatewayProxyEvent => ({
    body: null,
    headers: {},
    multiValueHeaders: {},
    httpMethod: 'POST',
    isBase64Encoded: false,
    path: '/upload',
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {} as any,
    resource: '',
    ...overrides
  });

  describe('CORS handling', () => {
    it('should handle OPTIONS request', async () => {
      const event = createEvent({ httpMethod: 'OPTIONS' });
      const result = await handler(event);

      expect(result.statusCode).toBe(200);
      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin', '*');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods');
    });

    it('should include CORS headers in all responses', async () => {
      const event = createEvent({ httpMethod: 'GET' });
      const result = await handler(event);

      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin', '*');
    });
  });

  describe('Method validation', () => {
    it('should reject non-POST requests', async () => {
      const event = createEvent({ httpMethod: 'GET' });
      const result = await handler(event);

      expect(result.statusCode).toBe(405);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Method not allowed');
    });

    it('should accept POST requests', async () => {
      const fileContent = Buffer.from('print("hello")').toString('base64');
      const event = createEvent({
        httpMethod: 'POST',
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/x-python',
          fileContent
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(200);
    });
  });

  describe('Request validation', () => {
    it('should reject request without body', async () => {
      const event = createEvent({ body: null });
      const result = await handler(event);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Request body is required');
    });

    it('should reject invalid JSON', async () => {
      const event = createEvent({ body: 'invalid json' });
      const result = await handler(event);

      expect(result.statusCode).toBe(500);
    });

    it('should reject invalid base64 content', async () => {
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/plain',
          fileContent: 'not-valid-base64!!!'
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toContain('Invalid base64');
    });
  });

  describe('File validation', () => {
    it('should reject file with invalid extension', async () => {
      const fileContent = Buffer.from('test').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.exe',
          contentType: 'application/octet-stream',
          fileContent
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Validation failed');
      expect(body.details).toBeDefined();
    });

    it('should reject file exceeding size limit', async () => {
      // Create content larger than 10MB
      const largeContent = Buffer.alloc(11 * 1024 * 1024, 'a').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/plain',
          fileContent: largeContent
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Validation failed');
    });

    it('should reject path traversal attempts', async () => {
      const fileContent = Buffer.from('test').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: '../../../etc/passwd',
          contentType: 'text/plain',
          fileContent
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Validation failed');
    });
  });

  describe('Successful upload', () => {
    it('should upload valid file successfully', async () => {
      const fileContent = Buffer.from('print("hello world")').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/x-python',
          fileContent
        })
      });

      const result = await handler(event);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body).toHaveProperty('fileId', 'test-file-id');
      expect(body).toHaveProperty('filename', 'test.py');
      expect(body).toHaveProperty('s3Url');
      expect(body).toHaveProperty('s3Key');
      expect(body).toHaveProperty('fileSize');
      expect(body).toHaveProperty('language', 'python');
      expect(body).toHaveProperty('uploadedAt');
    });

    it('should detect language from filename', async () => {
      const fileContent = Buffer.from('console.log("hello")').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.js',
          contentType: 'application/javascript',
          fileContent
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.language).toBe('javascript');
    });

    it('should use provided language if specified', async () => {
      const fileContent = Buffer.from('test').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/plain',
          fileContent,
          language: 'custom-language'
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.language).toBe('custom-language');
    });

    it('should call S3Uploader with correct parameters', async () => {
      const fileContent = Buffer.from('print("hello")').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/x-python',
          fileContent
        })
      });

      await handler(event);

      expect(mockUploadFile).toHaveBeenCalledTimes(1);
      expect(mockUploadFile).toHaveBeenCalledWith(
        'test.py',
        expect.any(Buffer),
        'text/x-python'
      );
    });
  });

  describe('Error handling', () => {
    it('should handle S3 upload errors', async () => {
      mockUploadFile.mockRejectedValueOnce(new Error('S3 error'));

      const fileContent = Buffer.from('test').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/plain',
          fileContent
        })
      });

      const result = await handler(event);
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('Internal server error');
    });

    it('should log errors', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      mockUploadFile.mockRejectedValueOnce(new Error('Test error'));

      const fileContent = Buffer.from('test').toString('base64');
      const event = createEvent({
        body: JSON.stringify({
          filename: 'test.py',
          contentType: 'text/plain',
          fileContent
        })
      });

      await handler(event);
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
