/**
 * S3 upload utilities
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';

export interface S3UploadResult {
  fileId: string;
  s3Key: string;
  s3Url: string;
}

export class S3Uploader {
  private s3Client: S3Client;
  private bucketName: string;

  constructor(bucketName?: string, region?: string) {
    this.bucketName = bucketName || process.env.CODE_BUCKET_NAME || process.env.S3_BUCKET_NAME || '';
    this.s3Client = new S3Client({
      region: region || process.env.AWS_REGION || 'us-east-1'
    });
  }

  /**
   * Upload file to S3
   */
  async uploadFile(
    filename: string,
    content: Buffer,
    contentType: string
  ): Promise<S3UploadResult> {
    if (!this.bucketName) {
      throw new Error('S3 bucket name not configured');
    }

    // Generate unique file ID
    const fileId = uuidv4();
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const s3Key = `uploads/${timestamp}/${fileId}/${filename}`;

    try {
      // Upload to S3
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: s3Key,
        Body: content,
        ContentType: contentType,
        Metadata: {
          'original-filename': filename,
          'file-id': fileId,
          'uploaded-at': new Date().toISOString()
        },
        ServerSideEncryption: 'AES256'
      });

      await this.s3Client.send(command);

      // Construct S3 URL
      const s3Url = `s3://${this.bucketName}/${s3Key}`;

      return {
        fileId,
        s3Key,
        s3Url
      };
    } catch (error) {
      console.error('S3 upload error:', error);
      throw new Error(`Failed to upload file to S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate presigned URL for file access (optional, for future use)
   */
  async getPresignedUrl(_s3Key: string, _expiresIn: number = 3600): Promise<string> {
    // This would use GetObjectCommand with presigned URL generation
    // Not implemented in this version as we're using direct S3 access from Lambda
    throw new Error('Not implemented');
  }
}
