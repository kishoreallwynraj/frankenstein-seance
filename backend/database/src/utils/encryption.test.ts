import { EncryptionService, getEncryptionService } from './encryption';
import { KMSClient, EncryptCommand, DecryptCommand } from '@aws-sdk/client-kms';

// Mock AWS SDK
jest.mock('@aws-sdk/client-kms');

describe('EncryptionService', () => {
  let encryptionService: EncryptionService;
  const mockKeyId = 'test-key-id';
  const mockPlaintext = 'function hello() { console.log("world"); }';
  const mockCiphertext = 'bW9ja2VuY3J5cHRlZGRhdGE='; // base64 encoded mock

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.KMS_KEY_ID = mockKeyId;
    encryptionService = new EncryptionService(mockKeyId);
  });

  afterEach(() => {
    delete process.env.KMS_KEY_ID;
  });

  describe('constructor', () => {
    it('should create instance with provided key ID', () => {
      const service = new EncryptionService('custom-key-id');
      expect(service).toBeInstanceOf(EncryptionService);
    });

    it('should use environment variable if no key ID provided', () => {
      process.env.KMS_KEY_ID = 'env-key-id';
      const service = new EncryptionService();
      expect(service).toBeInstanceOf(EncryptionService);
    });

    it('should throw error if no key ID available', () => {
      delete process.env.KMS_KEY_ID;
      expect(() => new EncryptionService()).toThrow('KMS_KEY_ID environment variable is required');
    });
  });

  describe('encrypt', () => {
    it('should encrypt plaintext successfully', async () => {
      const mockCiphertextBlob = Buffer.from('encrypted-data');
      
      (KMSClient.prototype.send as jest.Mock).mockResolvedValueOnce({
        CiphertextBlob: mockCiphertextBlob,
      });

      const result = await encryptionService.encrypt(mockPlaintext);

      expect(result).toBe(mockCiphertextBlob.toString('base64'));
      expect(KMSClient.prototype.send).toHaveBeenCalledWith(
        expect.any(EncryptCommand)
      );
    });

    it('should throw error for empty plaintext', async () => {
      await expect(encryptionService.encrypt('')).rejects.toThrow('Cannot encrypt empty content');
    });

    it('should handle encryption failure', async () => {
      (KMSClient.prototype.send as jest.Mock).mockRejectedValueOnce(
        new Error('KMS service error')
      );

      await expect(encryptionService.encrypt(mockPlaintext)).rejects.toThrow(
        'Failed to encrypt data: KMS service error'
      );
    });

    it('should throw error if no ciphertext returned', async () => {
      (KMSClient.prototype.send as jest.Mock).mockResolvedValueOnce({
        CiphertextBlob: null,
      });

      await expect(encryptionService.encrypt(mockPlaintext)).rejects.toThrow(
        'Encryption failed: no ciphertext returned'
      );
    });
  });

  describe('decrypt', () => {
    it('should decrypt ciphertext successfully', async () => {
      const mockPlaintextBlob = Buffer.from(mockPlaintext);
      
      (KMSClient.prototype.send as jest.Mock).mockResolvedValueOnce({
        Plaintext: mockPlaintextBlob,
      });

      const result = await encryptionService.decrypt(mockCiphertext);

      expect(result).toBe(mockPlaintext);
      expect(KMSClient.prototype.send).toHaveBeenCalledWith(
        expect.any(DecryptCommand)
      );
    });

    it('should throw error for empty ciphertext', async () => {
      await expect(encryptionService.decrypt('')).rejects.toThrow('Cannot decrypt empty content');
    });

    it('should handle decryption failure', async () => {
      (KMSClient.prototype.send as jest.Mock).mockRejectedValueOnce(
        new Error('KMS service error')
      );

      await expect(encryptionService.decrypt(mockCiphertext)).rejects.toThrow(
        'Failed to decrypt data: KMS service error'
      );
    });

    it('should throw error if no plaintext returned', async () => {
      (KMSClient.prototype.send as jest.Mock).mockResolvedValueOnce({
        Plaintext: null,
      });

      await expect(encryptionService.decrypt(mockCiphertext)).rejects.toThrow(
        'Decryption failed: no plaintext returned'
      );
    });
  });

  describe('isEnabled', () => {
    it('should return true when key ID is set', () => {
      expect(encryptionService.isEnabled()).toBe(true);
    });
  });

  describe('encrypt and decrypt round-trip', () => {
    it('should successfully encrypt and decrypt data', async () => {
      const mockCiphertextBlob = Buffer.from('encrypted-data');
      const mockPlaintextBlob = Buffer.from(mockPlaintext);

      // Mock encrypt
      (KMSClient.prototype.send as jest.Mock).mockResolvedValueOnce({
        CiphertextBlob: mockCiphertextBlob,
      });

      const encrypted = await encryptionService.encrypt(mockPlaintext);

      // Mock decrypt
      (KMSClient.prototype.send as jest.Mock).mockResolvedValueOnce({
        Plaintext: mockPlaintextBlob,
      });

      const decrypted = await encryptionService.decrypt(encrypted);

      expect(decrypted).toBe(mockPlaintext);
    });
  });

  describe('getEncryptionService', () => {
    it('should return singleton instance', () => {
      const service1 = getEncryptionService(mockKeyId);
      const service2 = getEncryptionService(mockKeyId);
      
      expect(service1).toBe(service2);
    });

    it('should create new instance if none exists', () => {
      const service = getEncryptionService(mockKeyId);
      expect(service).toBeInstanceOf(EncryptionService);
    });
  });
});
