import { KMSClient, EncryptCommand, DecryptCommand } from '@aws-sdk/client-kms';

/**
 * Encryption utility for sensitive code content using AWS KMS
 */
export class EncryptionService {
  private kmsClient: KMSClient;
  private keyId: string;

  constructor(keyId?: string) {
    this.kmsClient = new KMSClient({});
    this.keyId = keyId || process.env.KMS_KEY_ID || '';
    
    if (!this.keyId) {
      throw new Error('KMS_KEY_ID environment variable is required');
    }
  }

  /**
   * Encrypt sensitive code content
   * @param plaintext - The code content to encrypt
   * @returns Base64-encoded encrypted data
   */
  async encrypt(plaintext: string): Promise<string> {
    if (!plaintext) {
      throw new Error('Cannot encrypt empty content');
    }

    try {
      const command = new EncryptCommand({
        KeyId: this.keyId,
        Plaintext: Buffer.from(plaintext, 'utf-8'),
      });

      const response = await this.kmsClient.send(command);
      
      if (!response.CiphertextBlob) {
        throw new Error('Encryption failed: no ciphertext returned');
      }

      // Convert to base64 for storage
      return Buffer.from(response.CiphertextBlob).toString('base64');
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error(`Failed to encrypt data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Decrypt encrypted code content
   * @param ciphertext - Base64-encoded encrypted data
   * @returns Decrypted plaintext
   */
  async decrypt(ciphertext: string): Promise<string> {
    if (!ciphertext) {
      throw new Error('Cannot decrypt empty content');
    }

    try {
      // Convert from base64
      const ciphertextBlob = Buffer.from(ciphertext, 'base64');

      const command = new DecryptCommand({
        CiphertextBlob: ciphertextBlob,
        KeyId: this.keyId,
      });

      const response = await this.kmsClient.send(command);
      
      if (!response.Plaintext) {
        throw new Error('Decryption failed: no plaintext returned');
      }

      return Buffer.from(response.Plaintext).toString('utf-8');
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error(`Failed to decrypt data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Check if encryption is enabled
   */
  isEnabled(): boolean {
    return !!this.keyId && this.keyId.length > 0;
  }
}

// Singleton instance
let encryptionService: EncryptionService | null = null;

/**
 * Get or create the encryption service instance
 */
export function getEncryptionService(keyId?: string): EncryptionService {
  if (!encryptionService) {
    encryptionService = new EncryptionService(keyId);
  }
  return encryptionService;
}
