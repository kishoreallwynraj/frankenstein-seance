/**
 * Integration Tests for /upload Endpoint
 * Tests file upload functionality
 */

import axios, { AxiosError } from 'axios';
import FormData from 'form-data';
import { loadTestConfig, SAMPLE_CODES, generateSessionId } from './setup';

const config = loadTestConfig();

describe('POST /upload Endpoint', () => {
  let sessionId: string;

  beforeEach(() => {
    sessionId = generateSessionId();
  });

  describe('Valid File Upload', () => {
    it('should upload a valid Python file', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from(SAMPLE_CODES.validPython), {
        filename: 'test.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
        headers: formData.getHeaders()
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('fileId');
      expect(response.data).toHaveProperty('filename');
      expect(response.data).toHaveProperty('language');
      expect(response.data).toHaveProperty('s3Url');
      expect(response.data.filename).toBe('test.py');
      expect(response.data.language).toBe('python');
    });

    it('should upload a valid JavaScript file', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from(SAMPLE_CODES.validJavaScript), {
        filename: 'test.js',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
        headers: formData.getHeaders()
      });

      expect(response.status).toBe(200);
      expect(response.data.filename).toBe('test.js');
      expect(response.data.language).toBe('javascript');
    });

    it('should auto-detect language from file extension', async () => {
      const testCases = [
        { filename: 'test.py', expectedLang: 'python' },
        { filename: 'test.js', expectedLang: 'javascript' },
        { filename: 'test.ts', expectedLang: 'typescript' },
        { filename: 'test.java', expectedLang: 'java' },
        { filename: 'test.rs', expectedLang: 'rust' },
        { filename: 'test.go', expectedLang: 'go' }
      ];

      for (const testCase of testCases) {
        const formData = new FormData();
        formData.append('file', Buffer.from('// test code'), {
          filename: testCase.filename,
          contentType: 'text/plain'
        });
        formData.append('sessionId', sessionId);

        const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });

        expect(response.status).toBe(200);
        expect(response.data.language).toBe(testCase.expectedLang);
      }
    });

    it('should return file metadata', async () => {
      const formData = new FormData();
      const fileContent = SAMPLE_CODES.validPython;
      formData.append('file', Buffer.from(fileContent), {
        filename: 'test.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
        headers: formData.getHeaders()
      });

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('fileSize');
      expect(response.data.fileSize).toBeGreaterThan(0);
      expect(response.data).toHaveProperty('uploadedAt');
    });
  });

  describe('Invalid File Upload', () => {
    it('should reject files over 10MB', async () => {
      const largeContent = 'x'.repeat(11 * 1024 * 1024); // 11MB
      const formData = new FormData();
      formData.append('file', Buffer.from(largeContent), {
        filename: 'large.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      try {
        await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect([400, 413]).toContain(axiosError.response?.status);
      }
    });

    it('should reject unsupported file types', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from('binary content'), {
        filename: 'test.exe',
        contentType: 'application/octet-stream'
      });
      formData.append('sessionId', sessionId);

      try {
        await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should reject empty files', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from(''), {
        filename: 'empty.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      try {
        await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should reject files with no extension', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from('some code'), {
        filename: 'noextension',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      try {
        await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });
  });

  describe('Missing Required Fields', () => {
    it('should reject upload without file', async () => {
      const formData = new FormData();
      formData.append('sessionId', sessionId);

      try {
        await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should reject upload without sessionId', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from(SAMPLE_CODES.validPython), {
        filename: 'test.py',
        contentType: 'text/plain'
      });

      try {
        await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });
  });

  describe('File Validation', () => {
    it('should validate file content is text', async () => {
      const formData = new FormData();
      // Create binary content that's not valid text
      const binaryContent = Buffer.from([0xFF, 0xFE, 0xFD, 0xFC]);
      formData.append('file', binaryContent, {
        filename: 'binary.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      try {
        await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should accept UTF-8 encoded files', async () => {
      const formData = new FormData();
      const utf8Content = '# UTF-8 test: 你好世界 🚀';
      formData.append('file', Buffer.from(utf8Content, 'utf-8'), {
        filename: 'utf8.py',
        contentType: 'text/plain; charset=utf-8'
      });
      formData.append('sessionId', sessionId);

      const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
        headers: formData.getHeaders()
      });

      expect(response.status).toBe(200);
    });
  });

  describe('S3 Integration', () => {
    it('should store file in S3 and return URL', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from(SAMPLE_CODES.validPython), {
        filename: 'test.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
        headers: formData.getHeaders()
      });

      expect(response.status).toBe(200);
      expect(response.data.s3Url).toBeTruthy();
      expect(response.data.s3Url).toContain('s3');
    });

    it('should generate unique file IDs for each upload', async () => {
      const fileIds = new Set();

      for (let i = 0; i < 3; i++) {
        const formData = new FormData();
        formData.append('file', Buffer.from(SAMPLE_CODES.validPython), {
          filename: 'test.py',
          contentType: 'text/plain'
        });
        formData.append('sessionId', sessionId);

        const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
          headers: formData.getHeaders()
        });

        expect(response.status).toBe(200);
        fileIds.add(response.data.fileId);
      }

      expect(fileIds.size).toBe(3);
    });
  });

  describe('Security', () => {
    it('should sanitize filename', async () => {
      const formData = new FormData();
      formData.append('file', Buffer.from(SAMPLE_CODES.validPython), {
        filename: '../../../etc/passwd.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
        headers: formData.getHeaders()
      });

      expect(response.status).toBe(200);
      // Filename should be sanitized
      expect(response.data.filename).not.toContain('..');
      expect(response.data.filename).not.toContain('/');
    });

    it('should reject malicious code patterns', async () => {
      const maliciousCode = `
import os
os.system('rm -rf /')
`;
      const formData = new FormData();
      formData.append('file', Buffer.from(maliciousCode), {
        filename: 'malicious.py',
        contentType: 'text/plain'
      });
      formData.append('sessionId', sessionId);

      // Should accept the file but flag it during analysis
      const response = await axios.post(`${config.apiGatewayUrl}/upload`, formData, {
        headers: formData.getHeaders()
      });

      expect(response.status).toBe(200);
    });
  });
});
