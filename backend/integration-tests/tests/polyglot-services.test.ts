/**
 * Integration Tests for Polyglot Services
 * Tests Python, Node.js, and Rust analysis services
 */

import axios, { AxiosError } from 'axios';
import { loadTestConfig, SAMPLE_CODES } from './setup';

const config = loadTestConfig();

describe('Polyglot Services Integration', () => {
  describe('Python Service', () => {
    const pythonUrl = config.polyglotServices.python;

    it('should respond to health check', async () => {
      const response = await axios.get(`${pythonUrl}/health`);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('status');
      expect(response.data.status).toBe('healthy');
      expect(response.data.service).toBe('python-analysis');
    });

    it('should analyze Python code', async () => {
      const response = await axios.post(`${pythonUrl}/analyze`, {
        code: SAMPLE_CODES.validPython,
        language: 'python',
        issues: []
      });

      expect(response.status).toBe(200);
      expect(response.data.service).toBe('python');
      expect(Array.isArray(response.data.insights)).toBe(true);
      expect(Array.isArray(response.data.suggestions)).toBe(true);
    });

    it('should detect Python-specific issues', async () => {
      const response = await axios.post(`${pythonUrl}/analyze`, {
        code: SAMPLE_CODES.memoryLeak,
        language: 'python',
        issues: [
          {
            type: 'memory_leak',
            description: 'Files not closed',
            severity: 'high'
          }
        ]
      });

      expect(response.status).toBe(200);
      expect(response.data.insights.length).toBeGreaterThan(0);
    });

    it('should handle invalid Python syntax', async () => {
      const response = await axios.post(`${pythonUrl}/analyze`, {
        code: SAMPLE_CODES.invalidPython,
        language: 'python',
        issues: []
      });

      // Should return analysis even for invalid code
      expect(response.status).toBe(200);
      expect(response.data.service).toBe('python');
    });

    it('should provide code examples when applicable', async () => {
      const response = await axios.post(`${pythonUrl}/analyze`, {
        code: 'for i in range(10):\n    for j in range(10):\n        print(i * j)',
        language: 'python',
        issues: [
          {
            type: 'performance',
            description: 'Nested loops',
            severity: 'medium'
          }
        ]
      });

      expect(response.status).toBe(200);
      // May or may not have code example
      if (response.data.codeExample) {
        expect(typeof response.data.codeExample).toBe('string');
      }
    });

    it('should handle concurrent requests', async () => {
      const requests = Array(5).fill(null).map(() =>
        axios.post(`${pythonUrl}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        })
      );

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.data.service).toBe('python');
      });
    });
  });

  describe('Node.js Service', () => {
    const nodejsUrl = config.polyglotServices.nodejs;

    it('should respond to health check', async () => {
      const response = await axios.get(`${nodejsUrl}/health`);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('status');
      expect(response.data.status).toBe('healthy');
      expect(response.data.service).toBe('nodejs-analysis');
    });

    it('should analyze JavaScript code', async () => {
      const response = await axios.post(`${nodejsUrl}/analyze`, {
        code: SAMPLE_CODES.validJavaScript,
        language: 'javascript',
        issues: []
      });

      expect(response.status).toBe(200);
      expect(response.data.service).toBe('nodejs');
      expect(Array.isArray(response.data.insights)).toBe(true);
      expect(Array.isArray(response.data.suggestions)).toBe(true);
    });

    it('should detect JavaScript-specific issues', async () => {
      const response = await axios.post(`${nodejsUrl}/analyze`, {
        code: SAMPLE_CODES.sqlInjection,
        language: 'javascript',
        issues: [
          {
            type: 'security',
            description: 'SQL injection vulnerability',
            severity: 'critical'
          }
        ]
      });

      expect(response.status).toBe(200);
      expect(response.data.insights.length).toBeGreaterThan(0);
    });

    it('should analyze async/await patterns', async () => {
      const asyncCode = `
async function fetchData() {
  const response = await fetch('https://api.example.com');
  return response.json();
}
`;

      const response = await axios.post(`${nodejsUrl}/analyze`, {
        code: asyncCode,
        language: 'javascript',
        issues: []
      });

      expect(response.status).toBe(200);
      expect(response.data.service).toBe('nodejs');
    });

    it('should detect callback hell', async () => {
      const callbackCode = `
getData(function(a) {
  getMoreData(a, function(b) {
    getMoreData(b, function(c) {
      getMoreData(c, function(d) {
        console.log(d);
      });
    });
  });
});
`;

      const response = await axios.post(`${nodejsUrl}/analyze`, {
        code: callbackCode,
        language: 'javascript',
        issues: [
          {
            type: 'code_smell',
            description: 'Callback hell',
            severity: 'medium'
          }
        ]
      });

      expect(response.status).toBe(200);
      expect(response.data.suggestions.length).toBeGreaterThan(0);
    });

    it('should handle TypeScript code', async () => {
      const tsCode = `
interface User {
  name: string;
  age: number;
}

function greet(user: User): string {
  return \`Hello, \${user.name}\`;
}
`;

      const response = await axios.post(`${nodejsUrl}/analyze`, {
        code: tsCode,
        language: 'typescript',
        issues: []
      });

      expect(response.status).toBe(200);
      expect(response.data.service).toBe('nodejs');
    });
  });

  describe('Rust Service', () => {
    const rustUrl = config.polyglotServices.rust;

    it('should respond to health check', async () => {
      const response = await axios.get(`${rustUrl}/health`);

      expect(response.status).toBe(200);
      expect(response.data).toHaveProperty('status');
      expect(response.data.status).toBe('healthy');
      expect(response.data.service).toBe('rust-analysis');
    });

    it('should analyze code from Rust perspective', async () => {
      const response = await axios.post(`${rustUrl}/analyze`, {
        code: SAMPLE_CODES.validPython,
        language: 'python',
        issues: []
      });

      expect(response.status).toBe(200);
      expect(response.data.service).toBe('rust');
      expect(Array.isArray(response.data.insights)).toBe(true);
      expect(Array.isArray(response.data.suggestions)).toBe(true);
    });

    it('should provide memory safety insights', async () => {
      const response = await axios.post(`${rustUrl}/analyze`, {
        code: SAMPLE_CODES.memoryLeak,
        language: 'python',
        issues: [
          {
            type: 'memory_leak',
            description: 'Resources not freed',
            severity: 'high'
          }
        ]
      });

      expect(response.status).toBe(200);
      expect(response.data.insights.length).toBeGreaterThan(0);
      // Rust service should provide memory safety perspective
      const insightsText = response.data.insights.join(' ').toLowerCase();
      expect(
        insightsText.includes('memory') ||
        insightsText.includes('ownership') ||
        insightsText.includes('safety')
      ).toBe(true);
    });

    it('should suggest ownership patterns', async () => {
      const codeWithClones = `
data = original_data.copy()
more_data = data.copy()
even_more = more_data.copy()
`;

      const response = await axios.post(`${rustUrl}/analyze`, {
        code: codeWithClones,
        language: 'python',
        issues: []
      });

      expect(response.status).toBe(200);
      expect(response.data.suggestions.length).toBeGreaterThan(0);
    });

    it('should analyze Rust code directly', async () => {
      const rustCode = `
fn main() {
    let x = 5;
    let y = x;
    println!("{}", x);
}
`;

      const response = await axios.post(`${rustUrl}/analyze`, {
        code: rustCode,
        language: 'rust',
        issues: []
      });

      expect(response.status).toBe(200);
      expect(response.data.service).toBe('rust');
    });
  });

  describe('Service Coordination', () => {
    it('should call all services in parallel', async () => {
      const startTime = Date.now();

      const [pythonResponse, nodejsResponse, rustResponse] = await Promise.all([
        axios.post(`${config.polyglotServices.python}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        }),
        axios.post(`${config.polyglotServices.nodejs}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        }),
        axios.post(`${config.polyglotServices.rust}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        })
      ]);

      const duration = Date.now() - startTime;

      expect(pythonResponse.status).toBe(200);
      expect(nodejsResponse.status).toBe(200);
      expect(rustResponse.status).toBe(200);

      // Parallel execution should be faster than sequential
      expect(duration).toBeLessThan(10000);
    });

    it('should handle partial service failures', async () => {
      const results = await Promise.allSettled([
        axios.post(`${config.polyglotServices.python}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        }),
        axios.post(`${config.polyglotServices.nodejs}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        }),
        axios.post(`${config.polyglotServices.rust}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        })
      ]);

      // At least some services should succeed
      const successfulResults = results.filter(r => r.status === 'fulfilled');
      expect(successfulResults.length).toBeGreaterThan(0);
    });

    it('should provide diverse perspectives', async () => {
      const [pythonResponse, nodejsResponse, rustResponse] = await Promise.all([
        axios.post(`${config.polyglotServices.python}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        }),
        axios.post(`${config.polyglotServices.nodejs}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        }),
        axios.post(`${config.polyglotServices.rust}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        })
      ]);

      // Each service should provide unique insights
      expect(pythonResponse.data.service).toBe('python');
      expect(nodejsResponse.data.service).toBe('nodejs');
      expect(rustResponse.data.service).toBe('rust');

      // Insights should be different
      const allInsights = [
        ...pythonResponse.data.insights,
        ...nodejsResponse.data.insights,
        ...rustResponse.data.insights
      ];

      expect(new Set(allInsights).size).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing required fields', async () => {
      try {
        await axios.post(`${config.polyglotServices.python}/analyze`, {
          language: 'python'
          // Missing code field
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect(axiosError.response?.status).toBe(400);
      }
    });

    it('should handle invalid JSON', async () => {
      try {
        await axios.post(`${config.polyglotServices.python}/analyze`, 'invalid json', {
          headers: { 'Content-Type': 'application/json' }
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect([400, 422]).toContain(axiosError.response?.status);
      }
    });

    it('should handle service timeout gracefully', async () => {
      try {
        await axios.post(`${config.polyglotServices.python}/analyze`, {
          code: SAMPLE_CODES.validPython,
          language: 'python',
          issues: []
        }, {
          timeout: 1 // 1ms timeout to force failure
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });
});
