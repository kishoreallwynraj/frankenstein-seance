/**
 * Integration Tests for /analyze Endpoint
 * Tests the main analysis orchestration endpoint
 */

import axios, { AxiosError } from 'axios';
import { loadTestConfig, SAMPLE_CODES, generateSessionId } from './setup';

const config = loadTestConfig();

describe('POST /analyze Endpoint', () => {
  let sessionId: string;

  beforeEach(() => {
    sessionId = generateSessionId();
  });

  describe('Valid Code Analysis', () => {
    it('should analyze valid Python code successfully', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('analysisId');
      expect(response.data).toHaveProperty('status');
      expect(['queued', 'processing']).toContain(response.data.status);
    }, 15000);

    it('should analyze valid JavaScript code successfully', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validJavaScript,
        filename: 'test.js',
        language: 'javascript'
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('analysisId');
      expect(response.data.status).toBeDefined();
    }, 15000);

    it('should return websocket URL for real-time updates', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('websocketUrl');
      expect(response.data.websocketUrl).toContain('ws');
    }, 15000);
  });

  describe('Invalid Code Analysis', () => {
    it('should handle invalid Python syntax', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.invalidPython,
        filename: 'broken.py',
        language: 'python'
      });

      // Should still accept the request but may report errors in analysis
      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('analysisId');
    }, 15000);

    it('should handle empty code', async () => {
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: '',
          filename: 'empty.py',
          language: 'python'
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should handle very large code files', async () => {
      const largeCode = 'x = 1\n'.repeat(100000); // ~600KB
      
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: largeCode,
          filename: 'large.py',
          language: 'python'
        });
        fail('Should have thrown an error for file too large');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect([400, 413]).toContain(axiosError.response?.status);
      }
    });
  });

  describe('Missing Required Fields', () => {
    it('should reject request without sessionId', async () => {
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should reject request without code', async () => {
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          filename: 'test.py',
          language: 'python'
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should reject request without language', async () => {
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py'
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should reject request with unsupported language', async () => {
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: 'some code',
          filename: 'test.xyz',
          language: 'unsupported'
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });
  });

  describe('Sample Code Analysis', () => {
    it('should analyze code with known issues (memory leak)', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.memoryLeak,
        filename: 'memory-leak.py',
        language: 'python'
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('analysisId');
    }, 15000);

    it('should analyze code with security issues (SQL injection)', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.sqlInjection,
        filename: 'sql-injection.js',
        language: 'javascript'
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('analysisId');
    }, 15000);
  });

  describe('Rate Limiting', () => {
    it('should handle multiple concurrent requests', async () => {
      const requests = Array(5).fill(null).map(() =>
        axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        })
      );

      const responses = await Promise.all(requests);
      
      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.data).toHaveProperty('analysisId');
      });
    }, 30000);
  });
});
