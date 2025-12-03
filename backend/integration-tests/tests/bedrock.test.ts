/**
 * Integration Tests for AWS Bedrock Integration
 * Tests AI persona generation and synthesis
 */

import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { loadTestConfig, SAMPLE_CODES } from './setup';

const config = loadTestConfig();

describe('Bedrock Integration', () => {
  let bedrockClient: BedrockRuntimeClient;

  beforeAll(() => {
    bedrockClient = new BedrockRuntimeClient({
      region: config.bedrockConfig.region
    });
  });

  describe('Model Invocation', () => {
    it('should invoke Claude model successfully', async () => {
      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 100,
          messages: [
            {
              role: 'user',
              content: 'Say hello in one word.'
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      
      expect(response).toBeDefined();
      expect(response.body).toBeDefined();

      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      expect(responseBody.content).toBeDefined();
      expect(Array.isArray(responseBody.content)).toBe(true);
      expect(responseBody.content[0].text).toBeDefined();
    }, 15000);

    it('should handle different temperature settings', async () => {
      const temperatures = [0.3, 0.7, 1.0];

      for (const temp of temperatures) {
        const command = new InvokeModelCommand({
          modelId: config.bedrockConfig.modelId,
          contentType: 'application/json',
          accept: 'application/json',
          body: JSON.stringify({
            anthropic_version: 'bedrock-2023-05-31',
            max_tokens: 50,
            temperature: temp,
            messages: [
              {
                role: 'user',
                content: 'Respond with OK.'
              }
            ]
          })
        });

        const response = await bedrockClient.send(command);
        expect(response).toBeDefined();
      }
    }, 30000);

    it('should respect max_tokens limit', async () => {
      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 10,
          messages: [
            {
              role: 'user',
              content: 'Write a long story about programming.'
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      // Response should be truncated due to token limit
      expect(responseBody.stop_reason).toBe('max_tokens');
    }, 15000);
  });

  describe('Code Analysis', () => {
    it('should analyze code and identify issues', async () => {
      const prompt = `Analyze this Python code and identify any issues:

${SAMPLE_CODES.validPython}

List any bugs, security issues, or improvements. Be concise.`;

      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 500,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      expect(responseBody.content[0].text).toBeDefined();
      expect(responseBody.content[0].text.length).toBeGreaterThan(0);
    }, 20000);

    it('should detect security vulnerabilities', async () => {
      const prompt = `Analyze this code for security vulnerabilities:

${SAMPLE_CODES.sqlInjection}

Identify the security issue and explain it briefly.`;

      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 300,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      const analysisText = responseBody.content[0].text.toLowerCase();
      expect(
        analysisText.includes('sql') ||
        analysisText.includes('injection') ||
        analysisText.includes('security')
      ).toBe(true);
    }, 20000);
  });

  describe('Persona Generation', () => {
    it('should generate Grace Hopper persona response', async () => {
      const prompt = `You are Grace Hopper, the legendary 1960s programmer known for debugging and compiler design.

Review this code:
${SAMPLE_CODES.validPython}

Respond in character as Grace Hopper. Keep it under 100 words.`;

      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 300,
          temperature: 0.7,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      expect(responseBody.content[0].text).toBeDefined();
      expect(responseBody.content[0].text.length).toBeGreaterThan(0);
    }, 20000);

    it('should generate Dennis Ritchie persona response', async () => {
      const prompt = `You are Dennis Ritchie, creator of C and Unix. Known for simplicity and efficiency.

Review this code:
${SAMPLE_CODES.validPython}

Respond in character as Dennis Ritchie. Keep it under 100 words.`;

      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 300,
          temperature: 0.7,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      expect(responseBody.content[0].text).toBeDefined();
      expect(responseBody.content[0].text.length).toBeGreaterThan(0);
    }, 20000);

    it('should generate multiple persona responses', async () => {
      const personas = [
        'Grace Hopper (1960s, COBOL)',
        'Dennis Ritchie (1970s, C)',
        'Guido van Rossum (1990s, Python)'
      ];

      const responses = await Promise.all(
        personas.map(async (persona) => {
          const command = new InvokeModelCommand({
            modelId: config.bedrockConfig.modelId,
            contentType: 'application/json',
            accept: 'application/json',
            body: JSON.stringify({
              anthropic_version: 'bedrock-2023-05-31',
              max_tokens: 200,
              temperature: 0.7,
              messages: [
                {
                  role: 'user',
                  content: `You are ${persona}. Review this code briefly: ${SAMPLE_CODES.validPython}`
                }
              ]
            })
          });

          return bedrockClient.send(command);
        })
      );

      expect(responses.length).toBe(3);
      responses.forEach(response => {
        expect(response).toBeDefined();
        expect(response.body).toBeDefined();
      });
    }, 30000);
  });

  describe('Synthesis', () => {
    it('should synthesize multiple perspectives', async () => {
      const personaResponses = [
        'Grace Hopper: This code needs better documentation and clearer variable names.',
        'Dennis Ritchie: Keep it simple. Avoid unnecessary complexity.',
        'Guido van Rossum: The code is readable but could use more Pythonic idioms.'
      ];

      const prompt = `Synthesize these code review perspectives into a unified recommendation:

${personaResponses.join('\n\n')}

Provide:
1. Common themes
2. Unique insights
3. Top 3 recommendations

Keep it under 150 words.`;

      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 400,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      const synthesisText = responseBody.content[0].text;
      expect(synthesisText).toBeDefined();
      expect(synthesisText.length).toBeGreaterThan(0);
      
      // Should mention recommendations
      expect(
        synthesisText.toLowerCase().includes('recommend') ||
        synthesisText.toLowerCase().includes('suggest')
      ).toBe(true);
    }, 20000);

    it('should prioritize recommendations', async () => {
      const prompt = `Given these code issues:
- Missing error handling
- Poor variable names
- No documentation
- Inefficient algorithm

Prioritize these by impact and provide top 3 recommendations. Be concise.`;

      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 300,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      expect(responseBody.content[0].text).toBeDefined();
    }, 20000);
  });

  describe('Error Handling', () => {
    it('should handle invalid model ID', async () => {
      const command = new InvokeModelCommand({
        modelId: 'invalid-model-id',
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 100,
          messages: [
            {
              role: 'user',
              content: 'Hello'
            }
          ]
        })
      });

      try {
        await bedrockClient.send(command);
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error).toBeDefined();
        expect(error.name).toBeDefined();
      }
    });

    it('should handle malformed request body', async () => {
      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          // Missing required fields
          max_tokens: 100
        })
      });

      try {
        await bedrockClient.send(command);
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error).toBeDefined();
      }
    });

    it('should handle rate limiting gracefully', async () => {
      // Make multiple rapid requests
      const requests = Array(10).fill(null).map(() => {
        const command = new InvokeModelCommand({
          modelId: config.bedrockConfig.modelId,
          contentType: 'application/json',
          accept: 'application/json',
          body: JSON.stringify({
            anthropic_version: 'bedrock-2023-05-31',
            max_tokens: 10,
            messages: [
              {
                role: 'user',
                content: 'Hi'
              }
            ]
          })
        });

        return bedrockClient.send(command);
      });

      const results = await Promise.allSettled(requests);
      
      // Some requests should succeed
      const successful = results.filter(r => r.status === 'fulfilled');
      expect(successful.length).toBeGreaterThan(0);
    }, 30000);
  });

  describe('Response Parsing', () => {
    it('should parse response correctly', async () => {
      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 100,
          messages: [
            {
              role: 'user',
              content: 'Respond with a JSON object containing a "message" field with value "test".'
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      expect(responseBody).toHaveProperty('content');
      expect(responseBody).toHaveProperty('stop_reason');
      expect(responseBody).toHaveProperty('usage');
      expect(responseBody.usage).toHaveProperty('input_tokens');
      expect(responseBody.usage).toHaveProperty('output_tokens');
    }, 15000);

    it('should extract code examples from response', async () => {
      const prompt = `Provide a Python code example for error handling. Use markdown code blocks.`;

      const command = new InvokeModelCommand({
        modelId: config.bedrockConfig.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 300,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      const response = await bedrockClient.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      const text = responseBody.content[0].text;
      
      // Should contain code block markers
      expect(
        text.includes('```') ||
        text.includes('try') ||
        text.includes('except')
      ).toBe(true);
    }, 20000);
  });
});
