/**
 * Integration Tests for /samples Endpoint
 * Tests the sample code retrieval endpoint
 */

import axios, { AxiosError } from 'axios';
import { loadTestConfig } from './setup';

const config = loadTestConfig();

describe('GET /samples Endpoint', () => {
  describe('List All Samples', () => {
    it('should return all sample codes', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBeGreaterThan(0);
    });

    it('should return samples with required fields', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);

      expect(response.status).toBe(200);
      
      const sample = response.data[0];
      expect(sample).toHaveProperty('id');
      expect(sample).toHaveProperty('title');
      expect(sample).toHaveProperty('description');
      expect(sample).toHaveProperty('language');
      expect(sample).toHaveProperty('issueType');
      expect(sample).toHaveProperty('codeContent');
    });

    it('should return samples with valid issue types', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);

      expect(response.status).toBe(200);
      
      const validIssueTypes = [
        'memory_leak',
        'security',
        'performance',
        'code_smell',
        'legacy'
      ];

      response.data.forEach((sample: any) => {
        expect(validIssueTypes).toContain(sample.issueType);
      });
    });

    it('should return samples with valid languages', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);

      expect(response.status).toBe(200);
      
      const validLanguages = [
        'python',
        'javascript',
        'java',
        'c',
        'cpp',
        'rust',
        'go'
      ];

      response.data.forEach((sample: any) => {
        expect(validLanguages).toContain(sample.language.toLowerCase());
      });
    });
  });

  describe('Filter by Language', () => {
    it('should filter samples by Python language', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { language: 'python' }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      response.data.forEach((sample: any) => {
        expect(sample.language.toLowerCase()).toBe('python');
      });
    });

    it('should filter samples by JavaScript language', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { language: 'javascript' }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      response.data.forEach((sample: any) => {
        expect(sample.language.toLowerCase()).toBe('javascript');
      });
    });

    it('should return empty array for unsupported language', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { language: 'cobol' }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBe(0);
    });

    it('should handle case-insensitive language filter', async () => {
      const response1 = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { language: 'PYTHON' }
      });
      
      const response2 = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { language: 'python' }
      });

      expect(response1.status).toBe(200);
      expect(response2.status).toBe(200);
      expect(response1.data.length).toBe(response2.data.length);
    });
  });

  describe('Filter by Issue Type', () => {
    it('should filter samples by memory_leak issue type', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { issueType: 'memory_leak' }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      response.data.forEach((sample: any) => {
        expect(sample.issueType).toBe('memory_leak');
      });
    });

    it('should filter samples by security issue type', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { issueType: 'security' }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      response.data.forEach((sample: any) => {
        expect(sample.issueType).toBe('security');
      });
    });

    it('should filter samples by performance issue type', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { issueType: 'performance' }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      response.data.forEach((sample: any) => {
        expect(sample.issueType).toBe('performance');
      });
    });
  });

  describe('Combined Filters', () => {
    it('should filter by both language and issue type', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: {
          language: 'python',
          issueType: 'memory_leak'
        }
      });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
      
      response.data.forEach((sample: any) => {
        expect(sample.language.toLowerCase()).toBe('python');
        expect(sample.issueType).toBe('memory_leak');
      });
    });
  });

  describe('Sample Code Content', () => {
    it('should return non-empty code content', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);

      expect(response.status).toBe(200);
      
      response.data.forEach((sample: any) => {
        expect(sample.codeContent).toBeTruthy();
        expect(sample.codeContent.length).toBeGreaterThan(0);
      });
    });

    it('should return valid code syntax', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);

      expect(response.status).toBe(200);
      
      // Check that code content doesn't contain obvious errors
      response.data.forEach((sample: any) => {
        expect(sample.codeContent).not.toContain('undefined');
        expect(sample.codeContent).not.toContain('null');
      });
    });
  });

  describe('Expected Issues', () => {
    it('should include expected issues for samples', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);

      expect(response.status).toBe(200);
      
      // At least some samples should have expected issues defined
      const samplesWithIssues = response.data.filter((sample: any) => 
        sample.expectedIssues && sample.expectedIssues.length > 0
      );
      
      expect(samplesWithIssues.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid query parameters gracefully', async () => {
      const response = await axios.get(`${config.apiGatewayUrl}/samples`, {
        params: { invalidParam: 'value' }
      });

      // Should ignore invalid params and return all samples
      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  describe('Performance', () => {
    it('should respond quickly (under 1 second)', async () => {
      const startTime = Date.now();
      
      const response = await axios.get(`${config.apiGatewayUrl}/samples`);
      
      const duration = Date.now() - startTime;

      expect(response.status).toBe(200);
      expect(duration).toBeLessThan(1000);
    });
  });
});
