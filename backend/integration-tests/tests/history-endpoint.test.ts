/**
 * Integration Tests for /history Endpoint
 * Tests analysis history retrieval
 */

import axios, { AxiosError } from 'axios';
import { loadTestConfig, SAMPLE_CODES, generateSessionId, waitFor } from './setup';

const config = loadTestConfig();

describe('GET /history Endpoint', () => {
  let sessionId: string;

  beforeEach(() => {
    sessionId = generateSessionId();
  });

  describe('Retrieve History', () => {
    it('should return empty array for new session', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBe(0);
    });

    it('should return analyses after submission', async () => {
      // Submit an analysis
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      // Wait a bit for processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Retrieve history
      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBeGreaterThan(0);
    }, 15000);

    it('should return analyses with required fields', async () => {
      // Submit an analysis
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      await new Promise(resolve => setTimeout(resolve, 2000));

      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });

      expect(response.status).toBe(200);
      
      if (response.data.length > 0) {
        const analysis = response.data[0];
        expect(analysis).toHaveProperty('id');
        expect(analysis).toHaveProperty('filename');
        expect(analysis).toHaveProperty('language');
        expect(analysis).toHaveProperty('status');
        expect(analysis).toHaveProperty('createdAt');
      }
    }, 15000);

    it('should return analyses in reverse chronological order', async () => {
      // Submit multiple analyses
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'first.py',
        language: 'python'
      });

      await new Promise(resolve => setTimeout(resolve, 1000));

      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validJavaScript,
        filename: 'second.js',
        language: 'javascript'
      });

      await new Promise(resolve => setTimeout(resolve, 2000));

      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });

      expect(response.status).toBe(200);
      expect(response.data.length).toBeGreaterThanOrEqual(2);

      // Check that most recent is first
      const timestamps = response.data.map((a: any) => new Date(a.createdAt).getTime());
      for (let i = 1; i < timestamps.length; i++) {
        expect(timestamps[i - 1]).toBeGreaterThanOrEqual(timestamps[i]);
      }
    }, 20000);
  });

  describe('Pagination', () => {
    it('should support limit parameter', async () => {
      // Submit multiple analyses
      for (let i = 0; i < 5; i++) {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: `test${i}.py`,
          language: 'python'
        });
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      await new Promise(resolve => setTimeout(resolve, 2000));

      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId },
        params: { limit: 3 }
      });

      expect(response.status).toBe(200);
      expect(response.data.length).toBeLessThanOrEqual(3);
    }, 30000);

    it('should support offset parameter', async () => {
      // Submit multiple analyses
      for (let i = 0; i < 5; i++) {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: `test${i}.py`,
          language: 'python'
        });
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      await new Promise(resolve => setTimeout(resolve, 2000));

      const response1 = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId },
        params: { limit: 2, offset: 0 }
      });

      const response2 = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId },
        params: { limit: 2, offset: 2 }
      });

      expect(response1.status).toBe(200);
      expect(response2.status).toBe(200);

      // Results should be different
      if (response1.data.length > 0 && response2.data.length > 0) {
        expect(response1.data[0].id).not.toBe(response2.data[0].id);
      }
    }, 30000);

    it('should default to last 10 analyses', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });

      expect(response.status).toBe(200);
      expect(response.data.length).toBeLessThanOrEqual(10);
    });
  });

  describe('Filter by Language', () => {
    it('should filter analyses by language', async () => {
      // Submit analyses in different languages
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validJavaScript,
        filename: 'test.js',
        language: 'javascript'
      });

      await new Promise(resolve => setTimeout(resolve, 2000));

      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId },
        params: { language: 'python' }
      });

      expect(response.status).toBe(200);
      
      response.data.forEach((analysis: any) => {
        expect(analysis.language).toBe('python');
      });
    }, 20000);
  });

  describe('Filter by Date', () => {
    it('should filter analyses by date range', async () => {
      const startDate = new Date().toISOString();

      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      await new Promise(resolve => setTimeout(resolve, 2000));

      const endDate = new Date().toISOString();

      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId },
        params: {
          startDate,
          endDate
        }
      });

      expect(response.status).toBe(200);
      
      response.data.forEach((analysis: any) => {
        const createdAt = new Date(analysis.createdAt);
        expect(createdAt.getTime()).toBeGreaterThanOrEqual(new Date(startDate).getTime());
        expect(createdAt.getTime()).toBeLessThanOrEqual(new Date(endDate).getTime());
      });
    }, 15000);
  });

  describe('Get Specific Analysis', () => {
    it('should retrieve specific analysis by ID', async () => {
      // Submit an analysis
      const analyzeResponse = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      const analysisId = analyzeResponse.data.analysisId;

      await new Promise(resolve => setTimeout(resolve, 2000));

      const response = await axios.get(`${config.apiGatewayUrl}/history/${analysisId}`, {
        headers: { 'x-session-id': sessionId }
      });

      expect(response.status).toBe(200);
      expect(response.data.id).toBe(analysisId);
      expect(response.data).toHaveProperty('filename');
      expect(response.data).toHaveProperty('language');
    }, 15000);

    it('should return 404 for non-existent analysis', async () => {
      try {
        await axios.get(`${config.apiGatewayUrl}/history/non-existent-id`, {
          headers: { 'x-session-id': sessionId }
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(404);
      }
    });

    it('should not return analysis from different session', async () => {
      const otherSessionId = generateSessionId();

      // Submit analysis with different session
      const analyzeResponse = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId: otherSessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      const analysisId = analyzeResponse.data.analysisId;

      await new Promise(resolve => setTimeout(resolve, 2000));

      // Try to retrieve with original session
      try {
        await axios.get(`${config.apiGatewayUrl}/history/${analysisId}`, {
          headers: { 'x-session-id': sessionId }
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect([403, 404]).toContain(axiosError.response?.status);
      }
    }, 15000);
  });

  describe('Clear History', () => {
    it('should clear all analyses for session', async () => {
      // Submit analyses
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      await new Promise(resolve => setTimeout(resolve, 2000));

      // Verify history exists
      let response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });
      expect(response.data.length).toBeGreaterThan(0);

      // Clear history
      await axios.delete(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });

      // Verify history is empty
      response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });
      expect(response.data.length).toBe(0);
    }, 20000);
  });

  describe('Missing Session ID', () => {
    it('should reject request without session ID', async () => {
      try {
        await axios.get(`${config.apiGatewayUrl}/history`);
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });
  });

  describe('Analysis Status', () => {
    it('should include analysis status in history', async () => {
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      await new Promise(resolve => setTimeout(resolve, 2000));

      const response = await axios.get(`${config.apiGatewayUrl}/history`, {
        headers: { 'x-session-id': sessionId }
      });

      expect(response.status).toBe(200);
      
      if (response.data.length > 0) {
        const analysis = response.data[0];
        expect(analysis.status).toBeDefined();
        expect(['processing', 'complete', 'error']).toContain(analysis.status);
      }
    }, 15000);
  });
});
