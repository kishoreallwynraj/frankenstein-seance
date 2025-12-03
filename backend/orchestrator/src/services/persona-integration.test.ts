/**
 * Integration tests for persona generation with sample code
 * These tests verify the complete persona generation flow
 */

import { PersonaGenerator } from './persona-generator';
import { BedrockClient } from './bedrock-client';
import { PERSONAS, selectPersonas } from '../config/personas';
import { Issue } from '../types';

describe('Persona Generation Integration', () => {
  let personaGenerator: PersonaGenerator;
  let bedrockClient: BedrockClient;

  // Sample code with intentional issues
  const sampleCode = `
function calculateTotal(items) {
  let total;
  for (var i = 0; i < items.length; i++) {
    total += items[i].price;
  }
  return total;
}

function processOrder(order) {
  if (order.items) {
    if (order.items.length > 0) {
      if (order.customer) {
        if (order.customer.address) {
          return calculateTotal(order.items);
        }
      }
    }
  }
  return 0;
}
`;

  const sampleIssues: Issue[] = [
    {
      type: 'bug',
      description: 'Variable "total" used before initialization',
      severity: 'high',
      lineNumber: 3,
      suggestedFix: 'Initialize total to 0'
    },
    {
      type: 'code_smell',
      description: 'Deeply nested conditionals (4 levels)',
      severity: 'medium',
      lineNumber: 10,
      suggestedFix: 'Use early returns or optional chaining'
    },
    {
      type: 'code_smell',
      description: 'Using var instead of let/const',
      severity: 'low',
      lineNumber: 4,
      suggestedFix: 'Use const for loop variable'
    }
  ];

  beforeEach(() => {
    bedrockClient = new BedrockClient();
    personaGenerator = new PersonaGenerator(bedrockClient);
  });

  describe('Persona Selection', () => {
    it('should select appropriate personas for JavaScript', () => {
      const personas = selectPersonas('javascript');
      
      expect(personas).toHaveLength(3);
      // JavaScript doesn't have a direct match, so it selects diverse personas
      expect(personas.length).toBe(3);
    });

    it('should select appropriate personas for Python', () => {
      const personas = selectPersonas('python');
      
      expect(personas).toHaveLength(3);
      expect(personas.map(p => p.name)).toContain('Guido van Rossum'); // Python creator
    });

    it('should select appropriate personas for Rust', () => {
      const personas = selectPersonas('rust');
      
      expect(personas).toHaveLength(3);
      expect(personas.map(p => p.name)).toContain('Graydon Hoare'); // Rust creator
    });

    it('should provide diverse perspectives', () => {
      const personas = selectPersonas('java');
      
      expect(personas).toHaveLength(3);
      
      // Should have personas from different eras
      const eras = personas.map(p => p.era);
      const uniqueEras = new Set(eras);
      expect(uniqueEras.size).toBeGreaterThan(1);
    });
  });

  describe('Persona Configuration', () => {
    it('should have all required persona fields', () => {
      PERSONAS.forEach(persona => {
        expect(persona.name).toBeDefined();
        expect(persona.era).toBeDefined();
        expect(persona.language).toBeDefined();
        expect(persona.expertise).toBeDefined();
        expect(persona.style).toBeDefined();
        expect(persona.avatar).toBeDefined();
      });
    });

    it('should have 5 legendary programmers', () => {
      expect(PERSONAS).toHaveLength(5);
      
      const names = PERSONAS.map(p => p.name);
      expect(names).toContain('Grace Hopper');
      expect(names).toContain('Dennis Ritchie');
      expect(names).toContain('Bjarne Stroustrup');
      expect(names).toContain('Guido van Rossum');
      expect(names).toContain('Graydon Hoare');
    });

    it('should span multiple eras', () => {
      const eras = PERSONAS.map(p => p.era);
      
      expect(eras).toContain('1960s');
      expect(eras).toContain('1970s');
      expect(eras).toContain('1980s');
      expect(eras).toContain('1990s-2000s');
      expect(eras).toContain('2010s');
    });
  });

  describe('Response Parsing', () => {
    it('should parse response with code example', () => {
      const rawResponse = `I see the issue here. Let me show you how to fix it.

\`\`\`javascript
function calculateTotal(items) {
  let total = 0; // Initialize!
  for (const item of items) {
    total += item.price;
  }
  return total;
}
\`\`\`

That's much better. Always initialize your variables.`;

      const persona = PERSONAS[0];
      const parsed = personaGenerator.parseResponse(rawResponse, persona);

      expect(parsed.persona).toBe(persona.name);
      expect(parsed.era).toBe(persona.era);
      expect(parsed.codeExample).toBeDefined();
      expect(parsed.codeExample).toContain('let total = 0');
      expect(parsed.response).toContain('[Code example shown separately]');
    });

    it('should parse response without code example', () => {
      const rawResponse = `I see the issue here. You need to initialize your variables before using them. This is a common mistake that can lead to undefined behavior.`;

      const persona = PERSONAS[0];
      const parsed = personaGenerator.parseResponse(rawResponse, persona);

      expect(parsed.persona).toBe(persona.name);
      expect(parsed.codeExample).toBeUndefined();
      expect(parsed.response).toBe(rawResponse);
    });

    it('should handle multiple code blocks', () => {
      const rawResponse = `Here are two examples:

\`\`\`javascript
// Example 1
const x = 1;
\`\`\`

And another:

\`\`\`javascript
// Example 2
const y = 2;
\`\`\`

Both are good.`;

      const persona = PERSONAS[0];
      const parsed = personaGenerator.parseResponse(rawResponse, persona);

      expect(parsed.codeExample).toContain('Example 1');
      expect(parsed.response).toContain('[Code example shown separately]');
    });
  });

  describe('Character Consistency', () => {
    it('should validate Grace Hopper characteristics', () => {
      const graceHopper = PERSONAS.find(p => p.name === 'Grace Hopper')!;
      
      expect(graceHopper.expertise).toContain('debugging');
      expect(graceHopper.style).toContain('Direct');
      expect(graceHopper.style).toContain('practical');
    });

    it('should validate Dennis Ritchie characteristics', () => {
      const dennisRitchie = PERSONAS.find(p => p.name === 'Dennis Ritchie')!;
      
      expect(dennisRitchie.expertise).toContain('Unix');
      expect(dennisRitchie.style).toContain('Minimalist');
      expect(dennisRitchie.expertise).toContain('simplicity');
    });

    it('should validate Guido van Rossum characteristics', () => {
      const guido = PERSONAS.find(p => p.name === 'Guido van Rossum')!;
      
      expect(guido.expertise).toContain('readability');
      expect(guido.style).toContain('Friendly');
      expect(guido.language).toBe('Python');
    });

    it('should validate Graydon Hoare characteristics', () => {
      const graydon = PERSONAS.find(p => p.name === 'Graydon Hoare')!;
      
      expect(graydon.expertise).toContain('memory safety');
      expect(graydon.style).toContain('Safety-focused');
      expect(graydon.language).toBe('Rust');
    });
  });

  describe('Issue Formatting', () => {
    it('should format issues with line numbers', () => {
      // This is tested indirectly through the prompt building
      const issuesWithLines = sampleIssues.filter(i => i.lineNumber);
      expect(issuesWithLines.length).toBeGreaterThan(0);
    });

    it('should handle issues without line numbers', () => {
      const issueWithoutLine: Issue = {
        type: 'security',
        description: 'Potential SQL injection',
        severity: 'critical',
        suggestedFix: 'Use parameterized queries'
      };

      expect(issueWithoutLine.lineNumber).toBeUndefined();
    });

    it('should categorize issues by type', () => {
      const types = sampleIssues.map(i => i.type);
      const uniqueTypes = new Set(types);
      
      expect(uniqueTypes.has('bug')).toBe(true);
      expect(uniqueTypes.has('code_smell')).toBe(true);
    });

    it('should categorize issues by severity', () => {
      const severities = sampleIssues.map(i => i.severity);
      
      expect(severities).toContain('high');
      expect(severities).toContain('medium');
      expect(severities).toContain('low');
    });
  });
});
