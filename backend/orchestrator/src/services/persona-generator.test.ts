/**
 * Tests for PersonaGenerator service
 */

import { PersonaGenerator } from './persona-generator';
import { BedrockClient } from './bedrock-client';
import { Persona, Issue, PersonaResponse, SynthesisResult } from '../types';

// Mock BedrockClient
jest.mock('./bedrock-client');

describe('PersonaGenerator', () => {
  let personaGenerator: PersonaGenerator;
  let mockBedrockClient: jest.Mocked<BedrockClient>;

  const mockPersona: Persona = {
    name: 'Grace Hopper',
    era: '1960s',
    language: 'COBOL',
    expertise: 'debugging, compiler design, and code readability',
    style: 'Direct, practical, focused on clarity and maintainability',
    avatar: '/avatars/grace-hopper.png'
  };

  const mockIssues: Issue[] = [
    {
      type: 'bug',
      description: 'Variable used before initialization',
      severity: 'high',
      lineNumber: 10,
      suggestedFix: 'Initialize variable before use'
    },
    {
      type: 'code_smell',
      description: 'Function too long',
      severity: 'medium',
      lineNumber: 20,
      suggestedFix: 'Break into smaller functions'
    }
  ];

  const mockCode = `
function processData(data) {
  let result;
  for (let i = 0; i < data.length; i++) {
    result += data[i];
  }
  return result;
}
`;

  beforeEach(() => {
    mockBedrockClient = new BedrockClient() as jest.Mocked<BedrockClient>;
    personaGenerator = new PersonaGenerator(mockBedrockClient);
  });

  describe('generatePersonaResponse', () => {
    it('should generate persona response with character consistency', async () => {
      const mockResponse: PersonaResponse = {
        persona: 'Grace Hopper',
        era: '1960s',
        response: `I see you've got a bug here that reminds me of the moth I found in the Mark II. 

Your variable 'result' is being used before it's initialized. In my day, we learned to be explicit about our intentions. Initialize that variable to 0 or an empty string before you start adding to it.

The function is also doing too much. Remember: clear, maintainable code is code that others can debug. Break this into smaller, focused functions.

As I always say, "The most dangerous phrase is 'we've always done it this way.'" Let's fix this properly.`,
        codeExample: `function processData(data) {
  let result = 0; // Initialize!
  for (let i = 0; i < data.length; i++) {
    result += data[i];
  }
  return result;
}`
      };

      mockBedrockClient.generatePersonaResponse.mockResolvedValue(mockResponse);

      const result = await personaGenerator.generatePersonaResponse(
        mockPersona,
        mockCode,
        'javascript',
        mockIssues
      );

      expect(result).toEqual(mockResponse);
      expect(mockBedrockClient.generatePersonaResponse).toHaveBeenCalledWith(
        mockPersona,
        mockCode,
        'javascript',
        mockIssues
      );
    });

    it('should handle errors gracefully', async () => {
      mockBedrockClient.generatePersonaResponse.mockRejectedValue(
        new Error('Bedrock API error')
      );

      await expect(
        personaGenerator.generatePersonaResponse(
          mockPersona,
          mockCode,
          'javascript',
          mockIssues
        )
      ).rejects.toThrow('Bedrock API error');
    });

    it('should validate character consistency', async () => {
      const inconsistentResponse: PersonaResponse = {
        persona: 'Grace Hopper',
        era: '1960s',
        response: 'Grace Hopper would say that this code has issues. Grace Hopper thinks you should fix it. Grace Hopper recommends using better practices.',
        codeExample: undefined
      };

      mockBedrockClient.generatePersonaResponse.mockResolvedValue(inconsistentResponse);

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await personaGenerator.generatePersonaResponse(
        mockPersona,
        mockCode,
        'javascript',
        mockIssues
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Character consistency issues'),
        expect.any(Array)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('parseResponse', () => {
    it('should extract code example from response', () => {
      const rawResponse = `This is my review.

Here's a better approach:
\`\`\`javascript
function better() {
  return true;
}
\`\`\`

That's my advice.`;

      const result = personaGenerator.parseResponse(rawResponse, mockPersona);

      expect(result.persona).toBe('Grace Hopper');
      expect(result.era).toBe('1960s');
      expect(result.codeExample).toContain('function better()');
      expect(result.response).toContain('[Code example shown separately]');
    });

    it('should handle response without code example', () => {
      const rawResponse = 'This is my review without code.';

      const result = personaGenerator.parseResponse(rawResponse, mockPersona);

      expect(result.persona).toBe('Grace Hopper');
      expect(result.codeExample).toBeUndefined();
      expect(result.response).toBe(rawResponse);
    });
  });

  describe('character consistency validation', () => {
    it('should validate first-person perspective', async () => {
      const thirdPersonResponse: PersonaResponse = {
        persona: 'Grace Hopper',
        era: '1960s',
        response: 'Grace Hopper thinks this code needs work. She would recommend fixing the bugs.',
        codeExample: undefined
      };

      mockBedrockClient.generatePersonaResponse.mockResolvedValue(thirdPersonResponse);

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await personaGenerator.generatePersonaResponse(
        mockPersona,
        mockCode,
        'javascript',
        mockIssues
      );

      expect(consoleSpy).toHaveBeenCalled();
      const warningCall = consoleSpy.mock.calls[0];
      const issues = warningCall[1] as string[];
      expect(issues.some(issue => issue.includes('Response not in first person'))).toBe(true);

      consoleSpy.mockRestore();
    });

    it('should validate response length', async () => {
      const longResponse: PersonaResponse = {
        persona: 'Grace Hopper',
        era: '1960s',
        response: 'I think ' + 'word '.repeat(400), // 400+ words
        codeExample: undefined
      };

      mockBedrockClient.generatePersonaResponse.mockResolvedValue(longResponse);

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await personaGenerator.generatePersonaResponse(
        mockPersona,
        mockCode,
        'javascript',
        mockIssues
      );

      expect(consoleSpy).toHaveBeenCalled();
      const warningCall = consoleSpy.mock.calls[0];
      const issues = warningCall[1] as string[];
      expect(issues.some(issue => issue.includes('Response too long'))).toBe(true);

      consoleSpy.mockRestore();
    });

    it('should validate code example length', async () => {
      const longCodeResponse: PersonaResponse = {
        persona: 'Grace Hopper',
        era: '1960s',
        response: 'I have some code for you.',
        codeExample: Array(15).fill('line of code').join('\n') // 15 lines
      };

      mockBedrockClient.generatePersonaResponse.mockResolvedValue(longCodeResponse);

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await personaGenerator.generatePersonaResponse(
        mockPersona,
        mockCode,
        'javascript',
        mockIssues
      );

      expect(consoleSpy).toHaveBeenCalled();
      const warningCall = consoleSpy.mock.calls[0];
      const issues = warningCall[1] as string[];
      expect(issues.some(issue => issue.includes('Code example too long'))).toBe(true);

      consoleSpy.mockRestore();
    });
  });

  describe('persona-specific characteristics', () => {
    it('should include Grace Hopper characteristics', async () => {
      const response: PersonaResponse = {
        persona: 'Grace Hopper',
        era: '1960s',
        response: 'I see a bug here. Let me debug this for you. Good documentation is key to maintainable code.',
        codeExample: undefined
      };

      mockBedrockClient.generatePersonaResponse.mockResolvedValue(response);

      const result = await personaGenerator.generatePersonaResponse(
        mockPersona,
        mockCode,
        'javascript',
        mockIssues
      );

      // Should not warn about missing era references for Grace Hopper
      // because she uses debugging/documentation terminology
      expect(result.response).toContain('debug');
    });

    it('should handle Dennis Ritchie persona', async () => {
      const dennisPersona: Persona = {
        name: 'Dennis Ritchie',
        era: '1970s',
        language: 'C',
        expertise: 'systems programming, Unix philosophy, and simplicity',
        style: 'Minimalist, efficiency-focused, skeptical of complexity',
        avatar: '/avatars/dennis-ritchie.png'
      };

      const response: PersonaResponse = {
        persona: 'Dennis Ritchie',
        era: '1970s',
        response: 'Keep it simple. This code does too much. Unix philosophy: do one thing well.',
        codeExample: undefined
      };

      mockBedrockClient.generatePersonaResponse.mockResolvedValue(response);

      const result = await personaGenerator.generatePersonaResponse(
        dennisPersona,
        mockCode,
        'javascript',
        mockIssues
      );

      expect(result.persona).toBe('Dennis Ritchie');
      expect(result.response).toContain('simple');
    });
  });

  describe('generateSynthesis', () => {
    const mockPersonaResponses: PersonaResponse[] = [
      {
        persona: 'Grace Hopper',
        era: '1960s',
        response: 'I see initialization bugs. Always initialize your variables. Documentation is crucial.',
        codeExample: 'let result = 0;'
      },
      {
        persona: 'Dennis Ritchie',
        era: '1970s',
        response: 'Too complex. Simplify. Do one thing well.',
        codeExample: 'function sum(arr) { return arr.reduce((a,b) => a+b, 0); }'
      },
      {
        persona: 'Guido van Rossum',
        era: '1990s-2000s',
        response: 'Code readability matters. Use clear variable names. Pythonic approach would be cleaner.',
        codeExample: 'total = sum(data)'
      }
    ];

    it('should generate synthesis from multiple persona responses', async () => {
      const mockSynthesisResponse = `**Common Themes**: All reviewers agree on:
1. Variable initialization is critical
2. Code clarity and readability need improvement
3. Function complexity should be reduced

**Unique Insights**:
- Grace Hopper (1960s): Emphasizes debugging methodology and documentation
- Dennis Ritchie (1970s): Unix philosophy of simplicity and doing one thing well
- Guido van Rossum (1990s-2000s): Pythonic readability and expressive syntax

**Prioritized Recommendations**:
1. Initialize variables before use to prevent bugs
2. Break down complex functions into smaller, focused units
3. Use descriptive variable names for better readability
4. Add comprehensive documentation
5. Consider using built-in language features for common operations

**Code Example**:
\`\`\`javascript
function processData(data) {
  // Initialize to prevent bugs
  let result = 0;
  
  // Use built-in reduce for clarity
  return data.reduce((sum, value) => sum + value, result);
}
\`\`\`

**Final Verdict**: The code has fundamental issues with variable initialization that all reviewers identified. By combining Grace Hopper's debugging rigor, Dennis Ritchie's simplicity, and Guido van Rossum's readability focus, we get a clear path forward: initialize properly, simplify logic, and make the code self-documenting. Start with the initialization bug, then refactor for clarity.`;

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'javascript'
      );

      expect(result.summary).toBeTruthy();
      expect(result.commonThemes.length).toBeGreaterThanOrEqual(3);
      expect(result.commonThemes.some(theme => theme.includes('Variable initialization'))).toBe(true);
      expect(result.uniqueInsights.length).toBeGreaterThanOrEqual(3);
      expect(result.recommendations.length).toBeGreaterThanOrEqual(5);
      expect(result.recommendations.some(rec => rec.includes('Initialize variables'))).toBe(true);
      expect(result.codeExample).toContain('processData');
      expect(result.finalVerdict).toContain('initialization bug');
      expect(mockBedrockClient.invokeClaudeWithPrompt).toHaveBeenCalled();
    });

    it('should handle synthesis without code example', async () => {
      const mockSynthesisResponse = `**Common Themes**: 
1. All agree on initialization issues
2. Complexity needs reduction

**Unique Insights**:
- Grace: Documentation focus
- Dennis: Simplicity focus

**Prioritized Recommendations**:
1. Fix initialization
2. Simplify code
3. Add documentation

**Final Verdict**: Fix the bugs first, then refactor.`;

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'javascript'
      );

      expect(result.commonThemes).toHaveLength(2);
      expect(result.recommendations).toHaveLength(3);
      expect(result.codeExample).toBeUndefined();
      expect(result.finalVerdict).toContain('Fix the bugs');
    });

    it('should parse list items correctly', async () => {
      const mockSynthesisResponse = `**Common Themes**:
- First theme with details
- Second theme
- Third theme with more information

**Unique Insights**:
1. Numbered insight one
2. Numbered insight two

**Prioritized Recommendations**:
• Bullet point one
• Bullet point two
• Bullet point three

**Final Verdict**: Summary here.`;

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'javascript'
      );

      expect(result.commonThemes.length).toBeGreaterThan(0);
      expect(result.uniqueInsights.length).toBeGreaterThan(0);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    it('should handle malformed synthesis response gracefully', async () => {
      const mockSynthesisResponse = 'Just some text without proper formatting.';

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'javascript'
      );

      // Should still return a valid structure even if parsing fails
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('commonThemes');
      expect(result).toHaveProperty('uniqueInsights');
      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('finalVerdict');
    });

    it('should extract code example from synthesis', async () => {
      const mockSynthesisResponse = `**Common Themes**: Some themes

**Code Example**:
\`\`\`python
def process(data):
    return sum(data)
\`\`\`

**Final Verdict**: Good code.`;

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'python'
      );

      expect(result.codeExample).toContain('def process');
      expect(result.codeExample).toContain('sum(data)');
    });

    it('should format persona responses for synthesis prompt', async () => {
      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue('**Common Themes**: Test\n**Final Verdict**: Test');

      await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'javascript'
      );

      const callArgs = (mockBedrockClient.invokeClaudeWithPrompt as jest.Mock).mock.calls[0][0];
      
      // Verify prompt includes all persona responses
      expect(callArgs).toContain('Grace Hopper');
      expect(callArgs).toContain('Dennis Ritchie');
      expect(callArgs).toContain('Guido van Rossum');
      expect(callArgs).toContain('1960s');
      expect(callArgs).toContain('1970s');
      expect(callArgs).toContain('1990s-2000s');
    });

    it('should handle empty persona responses', async () => {
      const mockSynthesisResponse = `**Common Themes**: No responses provided
**Final Verdict**: Cannot synthesize without input.`;

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        [],
        mockCode,
        'javascript'
      );

      expect(result).toBeDefined();
      expect(result.finalVerdict).toContain('Cannot synthesize');
    });

    it('should handle synthesis API errors', async () => {
      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockRejectedValue(
        new Error('Bedrock synthesis error')
      );

      await expect(
        personaGenerator.generateSynthesis(
          mockPersonaResponses,
          mockCode,
          'javascript'
        )
      ).rejects.toThrow('Bedrock synthesis error');
    });

    it('should create appropriate summary', async () => {
      const mockSynthesisResponse = `This is an introductory paragraph that should become the summary.

**Common Themes**: Theme 1, Theme 2

**Final Verdict**: Conclusion.`;

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'javascript'
      );

      expect(result.summary).toContain('introductory paragraph');
    });

    it('should fall back to common themes for summary if no intro', async () => {
      const mockSynthesisResponse = `**Common Themes**: 
1. Critical initialization bug
2. Code complexity issues

**Final Verdict**: Fix it.`;

      mockBedrockClient.invokeClaudeWithPrompt = jest.fn().mockResolvedValue(mockSynthesisResponse);

      const result = await personaGenerator.generateSynthesis(
        mockPersonaResponses,
        mockCode,
        'javascript'
      );

      expect(result.summary).toContain('initialization bug');
    });
  });
});
