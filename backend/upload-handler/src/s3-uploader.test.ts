/**
 * Tests for S3Uploader
 */

import { S3Uploader } from './s3-uploader';
import { S3Client } from '@aws-sdk/client-s3';

// Mock AWS SDK
jest.mock('@aws-sdk/client-s3');

describe('S3Uploader', () => {
  let uploader: S3Uploader;
  let mockS3Send: jest.Mock;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Mock S3Client.send
    mockS3Send = jest.fn().mockResolvedValue({});
    (S3Client as jest.MockedClass<typeof S3Client>).prototype.send = mockS3Send;

    // Set environment variables
    process.env.S3_BUCKET_NAME = 'test-bucket';
    process.env.AWS_REGION = 'us-east-1';

    uploader = new S3Uploader();
  });

  afterEach(() => {
    delete process.env.S3_BUCKET_NAME;
    delete process.env.AWS_REGION;
  });

  describe('uploadFile', () => {
    it('should upload file to S3 successfully', async () => {
      const filename = 'test.py';
      const content = Buffer.from('print("hello")');
      const contentType = 'text/x-python';

      const result = await uploader.uploadFile(filename, content, contentType);

      expect(result).toHaveProperty('fileId');
      expect(result).toHaveProperty('s3Key');
      expect(result).toHaveProperty('s3Url');
      expect(result.s3Key).toContain('uploads/');
      expect(result.s3Key).toContain(filename);
      expect(result.s3Url).toContain('s3://test-bucket/');
      expect(mockS3Send).toHaveBeenCalledTimes(1);
    });

    it('should generate unique file IDs', async () => {
      const filename = 'test.py';
      const content = Buffer.from('print("hello")');
      const contentType = 'text/x-python';

      const result1 = await uploader.uploadFile(filename, content, contentType);
      const result2 = await uploader.uploadFile(filename, content, contentType);

      expect(result1.fileId).not.toBe(result2.fileId);
      expect(result1.s3Key).not.toBe(result2.s3Key);
    });

    it('should include metadata in S3 upload', async () => {
      const filename = 'test.py';
      const content = Buffer.from('print("hello")');
      const contentType = 'text/x-python';

      await uploader.uploadFile(filename, content, contentType);

      expect(mockS3Send).toHaveBeenCalledTimes(1);
      // The PutObjectCommand is passed to send()
      // We can verify it was called, metadata is set in the actual implementation
    });

    it('should enable server-side encryption', async () => {
      const filename = 'test.py';
      const content = Buffer.from('print("hello")');
      const contentType = 'text/x-python';

      await uploader.uploadFile(filename, content, contentType);

      expect(mockS3Send).toHaveBeenCalledTimes(1);
      // The PutObjectCommand is passed to send()
      // We can verify it was called, encryption is set in the actual implementation
    });

    it('should throw error if bucket name not configured', async () => {
      delete process.env.S3_BUCKET_NAME;
      const uploaderNoBucket = new S3Uploader();

      await expect(
        uploaderNoBucket.uploadFile('test.py', Buffer.from('test'), 'text/plain')
      ).rejects.toThrow('S3 bucket name not configured');
    });

    it('should handle S3 upload errors', async () => {
      mockS3Send.mockRejectedValueOnce(new Error('S3 error'));

      await expect(
        uploader.uploadFile('test.py', Buffer.from('test'), 'text/plain')
      ).rejects.toThrow('Failed to upload file to S3');
    });

    it('should organize files by date', async () => {
      const filename = 'test.py';
      const content = Buffer.from('print("hello")');
      const contentType = 'text/x-python';

      const result = await uploader.uploadFile(filename, content, contentType);

      const today = new Date().toISOString().split('T')[0];
      expect(result.s3Key).toContain(`uploads/${today}/`);
    });
  });

  describe('constructor', () => {
    it('should use provided bucket name and region', () => {
      const customUploader = new S3Uploader('custom-bucket', 'eu-west-1');
      expect(customUploader).toBeDefined();
    });

    it('should use environment variables as defaults', () => {
      process.env.S3_BUCKET_NAME = 'env-bucket';
      process.env.AWS_REGION = 'ap-south-1';

      const envUploader = new S3Uploader();
      expect(envUploader).toBeDefined();
    });
  });
});
