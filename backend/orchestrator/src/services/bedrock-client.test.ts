/**
 * Tests for Bedrock client
 */

import { BedrockClient } from './bedrock-client';
import { Persona, Issue } from '../types';

// Mock AWS SDK
jest.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: jest.fn().mockImplementation(() => ({
    send: jest.fn()
  })),
  InvokeModelCommand: jest.fn()
}));

describe('BedrockClient', () => {
  let client: BedrockClient;

  beforeEach(() => {
    client = new BedrockClient('us-east-1');
  });

  describe('analyzeCode', () => {
    it('should analyze code and return issues', async () => {
      // Mock the invokeClaude method
      const mockResponse = JSON.stringify([
        {
          type: 'bug',
          description: 'Undefined variable',
          severity: 'high',
          lineNumber: 10
        }
      ]);

      jest.spyOn(client as any, 'invokeClaude').mockResolvedValue(mockResponse);

      const result = await client.analyzeCode('const x = y;', 'javascript');

      expect(result.issues).toHaveLength(1);
      expect(result.issues[0].type).toBe('bug');
      expect(result.summary).toContain('1 issue');
    });

    it('should handle parse errors gracefully', async () => {
      jest.spyOn(client as any, 'invokeClaude').mockResolvedValue('Invalid JSON');

      const result = await client.analyzeCode('code', 'python');

      expect(result.issues).toHaveLength(0);
      expect(result.summary).toContain('no specific issues');
    });
  });

  describe('generatePersonaResponse', () => {
    it('should generate persona-specific response', async () => {
      const persona: Persona = {
        name: 'Grace Hopper',
        era: '1960s',
        language: 'COBOL',
        expertise: 'debugging',
        style: 'direct',
        avatar: '/avatar.png'
      };

      const mockResponse = 'As Grace Hopper, I recommend...\n```python\nprint("fixed")\n```';
      jest.spyOn(client as any, 'invokeClaude').mockResolvedValue(mockResponse);

      const issues: Issue[] = [
        { type: 'bug', description: 'Test', severity: 'low' }
      ];

      const result = await client.generatePersonaResponse(persona, 'code', 'python', issues);

      expect(result.persona).toBe('Grace Hopper');
      expect(result.era).toBe('1960s');
      expect(result.response).toContain('Grace Hopper');
      expect(result.codeExample).toBe('print("fixed")');
    });
  });

  describe('generateSynthesis', () => {
    it('should synthesize multiple perspectives', async () => {
      const personaResponses = [
        { persona: 'Grace Hopper', era: '1960s', response: 'Fix the bug' },
        { persona: 'Dennis Ritchie', era: '1970s', response: 'Keep it simple' }
      ];

      const polyglotInsights = [
        { service: 'python', insights: ['Use list comprehension'], suggestions: ['Optimize'] }
      ];

      const mockResponse = `
**Common Themes**: Both agree on simplicity
**Unique Insights**: Grace focuses on debugging
**Prioritized Recommendations**: 
1. Fix the bug
2. Simplify code
**Final Verdict**: Good code needs both fixes
      `;

      jest.spyOn(client as any, 'invokeClaude').mockResolvedValue(mockResponse);

      const result = await client.generateSynthesis(personaResponses, polyglotInsights);

      expect(result.commonThemes.length).toBeGreaterThan(0);
      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(result.finalVerdict).toBeTruthy();
    });
  });
});
