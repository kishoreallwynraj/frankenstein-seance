import request from 'supertest';
import app from '../src/app';

describe('API Routes', () => {
  describe('GET /health', () => {
    it('should return healthy status', async () => {
      const response = await request(app).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body.service).toBe('nodejs-analysis');
      expect(response.body.timestamp).toBeDefined();
    });
  });
  
  describe('POST /analyze', () => {
    it('should analyze code successfully', async () => {
      const response = await request(app)
        .post('/analyze')
        .send({
          code: 'const x = 1;',
          language: 'javascript',
          issues: []
        });
      
      expect(response.status).toBe(200);
      expect(response.body.service).toBe('nodejs');
      expect(response.body.insights).toBeInstanceOf(Array);
      expect(response.body.suggestions).toBeInstanceOf(Array);
    });
    
    it('should return 400 for missing code', async () => {
      const response = await request(app)
        .post('/analyze')
        .send({
          language: 'javascript'
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Missing required fields');
    });
    
    it('should return 400 for missing language', async () => {
      const response = await request(app)
        .post('/analyze')
        .send({
          code: 'const x = 1;'
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Missing required fields');
    });
    
    it('should return 400 for empty code', async () => {
      const response = await request(app)
        .post('/analyze')
        .send({
          code: '   ',
          language: 'javascript',
          issues: []
        });
      
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('non-empty string');
    });
    
    it('should handle issues array', async () => {
      const response = await request(app)
        .post('/analyze')
        .send({
          code: 'function test() {}',
          language: 'javascript',
          issues: [
            {
              type: 'performance',
              description: 'Slow function',
              severity: 'medium'
            }
          ]
        });
      
      expect(response.status).toBe(200);
      expect(response.body.service).toBe('nodejs');
    });
    
    it('should default to empty issues array if not provided', async () => {
      const response = await request(app)
        .post('/analyze')
        .send({
          code: 'const x = 1;',
          language: 'javascript'
        });
      
      expect(response.status).toBe(200);
      expect(response.body.service).toBe('nodejs');
    });
    
    it('should handle complex JavaScript code', async () => {
      const code = `
        async function fetchData() {
          try {
            const response = await fetch('/api/data');
            const data = await response.json();
            return data;
          } catch (error) {
            console.error('Error:', error);
            throw error;
          }
        }
      `;
      
      const response = await request(app)
        .post('/analyze')
        .send({
          code,
          language: 'javascript',
          issues: []
        });
      
      expect(response.status).toBe(200);
      expect(response.body.insights.length).toBeGreaterThan(0);
    });
    
    it('should handle TypeScript code', async () => {
      const code = `
        interface User {
          id: number;
          name: string;
        }
        
        function getUser(id: number): User {
          return { id, name: 'John' };
        }
      `;
      
      const response = await request(app)
        .post('/analyze')
        .send({
          code,
          language: 'typescript',
          issues: []
        });
      
      expect(response.status).toBe(200);
      expect(response.body.service).toBe('nodejs');
    });
    
    it('should return 500 for invalid code', async () => {
      const response = await request(app)
        .post('/analyze')
        .send({
          code: 'function test() {',
          language: 'javascript',
          issues: []
        });
      
      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Analysis failed');
      expect(response.body.details).toBeDefined();
    });
  });
  
  describe('404 handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app).get('/unknown');
      
      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Not found');
    });
  });
});
