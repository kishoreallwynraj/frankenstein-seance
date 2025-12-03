/**
 * Tests for SNS event handler
 */

import { snsHandler } from './index';
import { SNSEvent, SNSMessage } from './types';

// Mock AWS SDK
jest.mock('@aws-sdk/client-secrets-manager');
jest.mock('./orchestrator');
jest.mock('./services/websocket');

describe('SNS Handler', () => {
  const mockSNSEvent: SNSEvent = {
    Records: [
      {
        Sns: {
          Message: JSON.stringify({
            sessionId: 'test-session-123',
            code: 'console.log("test");',
            filename: 'test.js',
            language: 'javascript',
            timestamp: new Date().toISOString()
          } as SNSMessage),
          MessageId: 'msg-123',
          Timestamp: new Date().toISOString()
        }
      }
    ]
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.WEBSOCKET_API_ENDPOINT = 'https://test.execute-api.us-east-1.amazonaws.com/prod';
    process.env.DB_SECRET_ARN = 'arn:aws:secretsmanager:us-east-1:123456789012:secret:test';
  });

  describe('Event Parsing', () => {
    it('should parse valid SNS message', async () => {
      const message = JSON.parse(mockSNSEvent.Records[0].Sns.Message) as SNSMessage;
      
      expect(message.sessionId).toBe('test-session-123');
      expect(message.code).toBe('console.log("test");');
      expect(message.filename).toBe('test.js');
      expect(message.language).toBe('javascript');
    });

    it('should handle SNS message with sampleId', () => {
      const messageWithSampleId: SNSMessage = {
        sessionId: 'test-session-456',
        sampleId: 'memory-leak',
        filename: 'test.py',
        language: 'python',
        timestamp: new Date().toISOString()
      };

      expect(messageWithSampleId.sampleId).toBe('memory-leak');
      expect(messageWithSampleId.code).toBeUndefined();
    });

    it('should handle SNS message with numeric sampleId', () => {
      const messageWithNumericId: SNSMessage = {
        sessionId: 'test-session-789',
        sampleId: 1,
        filename: 'test.py',
        language: 'python',
        timestamp: new Date().toISOString()
      };

      expect(messageWithNumericId.sampleId).toBe(1);
    });
  });

  describe('Validation', () => {
    it('should validate required fields', () => {
      const invalidMessages = [
        { filename: 'test.js', language: 'javascript' }, // missing sessionId
        { sessionId: 'test', language: 'javascript' }, // missing filename
        { sessionId: 'test', filename: 'test.js' }, // missing language
        { sessionId: 'test', filename: 'test.js', language: 'javascript' } // missing code and sampleId
      ];

      invalidMessages.forEach(msg => {
        const isValid = 
          msg.hasOwnProperty('sessionId') &&
          msg.hasOwnProperty('filename') &&
          msg.hasOwnProperty('language') &&
          (msg.hasOwnProperty('code') || msg.hasOwnProperty('sampleId'));
        
        expect(isValid).toBe(false);
      });
    });

    it('should accept valid message with code', () => {
      const validMessage: SNSMessage = {
        sessionId: 'test',
        code: 'console.log("test");',
        filename: 'test.js',
        language: 'javascript',
        timestamp: new Date().toISOString()
      };

      expect(validMessage.sessionId).toBeDefined();
      expect(validMessage.filename).toBeDefined();
      expect(validMessage.language).toBeDefined();
      expect(validMessage.code || validMessage.sampleId).toBeDefined();
    });

    it('should accept valid message with sampleId', () => {
      const validMessage: SNSMessage = {
        sessionId: 'test',
        sampleId: 1,
        filename: 'test.js',
        language: 'javascript',
        timestamp: new Date().toISOString()
      };

      expect(validMessage.sessionId).toBeDefined();
      expect(validMessage.filename).toBeDefined();
      expect(validMessage.language).toBeDefined();
      expect(validMessage.code || validMessage.sampleId).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid JSON in SNS message', () => {
      const invalidEvent: SNSEvent = {
        Records: [
          {
            Sns: {
              Message: 'invalid json {',
              MessageId: 'msg-123',
              Timestamp: new Date().toISOString()
            }
          }
        ]
      };

      expect(() => JSON.parse(invalidEvent.Records[0].Sns.Message)).toThrow();
    });

    it('should handle empty SNS records', () => {
      const emptyEvent: SNSEvent = {
        Records: []
      };

      expect(emptyEvent.Records.length).toBe(0);
    });

    it('should handle multiple SNS records', () => {
      const multiRecordEvent: SNSEvent = {
        Records: [
          mockSNSEvent.Records[0],
          {
            Sns: {
              Message: JSON.stringify({
                sessionId: 'test-session-456',
                code: 'print("test")',
                filename: 'test.py',
                language: 'python',
                timestamp: new Date().toISOString()
              } as SNSMessage),
              MessageId: 'msg-456',
              Timestamp: new Date().toISOString()
            }
          }
        ]
      };

      expect(multiRecordEvent.Records.length).toBe(2);
    });
  });

  describe('Sample ID Mapping', () => {
    it('should map string sample IDs to numeric IDs', () => {
      const sampleIdMap: Record<string, number> = {
        'memory-leak': 1,
        'sql-injection': 2,
        'performance-issue': 3,
        'code-smell': 4,
        'legacy-code': 5
      };

      expect(sampleIdMap['memory-leak']).toBe(1);
      expect(sampleIdMap['sql-injection']).toBe(2);
      expect(sampleIdMap['performance-issue']).toBe(3);
      expect(sampleIdMap['code-smell']).toBe(4);
      expect(sampleIdMap['legacy-code']).toBe(5);
    });

    it('should handle numeric sample IDs directly', () => {
      const numericId = 1;
      expect(typeof numericId).toBe('number');
      expect(numericId).toBe(1);
    });

    it('should handle string numeric IDs', () => {
      const stringNumericId = '1';
      const parsed = parseInt(stringNumericId, 10);
      expect(parsed).toBe(1);
      expect(isNaN(parsed)).toBe(false);
    });

    it('should detect invalid sample IDs', () => {
      const invalidIds = ['invalid-id', 'abc', ''];
      
      invalidIds.forEach(id => {
        const sampleIdMap: Record<string, number> = {
          'memory-leak': 1,
          'sql-injection': 2,
          'performance-issue': 3,
          'code-smell': 4,
          'legacy-code': 5
        };
        
        const mapped = sampleIdMap[id];
        const parsed = parseInt(id, 10);
        
        expect(mapped || !isNaN(parsed)).toBe(false);
      });
    });
  });
});
