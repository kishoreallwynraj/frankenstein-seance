/**
 * Persona generation service with prompt templates and validation
 */

import { BedrockClient } from './bedrock-client';
import { Persona, Issue, PersonaResponse, SynthesisResult } from '../types';

export class PersonaGenerator {
  private bedrockClient: BedrockClient;

  constructor(bedrockClient: BedrockClient) {
    this.bedrockClient = bedrockClient;
  }

  /**
   * Generate persona-specific response with character consistency
   */
  async generatePersonaResponse(
    persona: Persona,
    code: string,
    language: string,
    issues: Issue[]
  ): Promise<PersonaResponse> {
    const prompt = this.buildPersonaPrompt(persona, code, language, issues);
    const response = await this.bedrockClient.generatePersonaResponse(
      persona,
      code,
      language,
      issues
    );

    // Validate character consistency
    const validationResult = this.validateCharacterConsistency(response, persona);
    
    if (!validationResult.isValid) {
      console.warn(`Character consistency issues for ${persona.name}:`, validationResult.issues);
    }

    return response;
  }

  /**
   * Build persona-specific prompt with character details
   */
  private buildPersonaPrompt(
    persona: Persona,
    code: string,
    language: string,
    issues: Issue[]
  ): string {
    const issuesSummary = this.formatIssuesSummary(issues);
    const characterGuidance = this.getCharacterGuidance(persona);

    return `You are ${persona.name}, the legendary ${persona.era} programmer known for ${persona.expertise}.

${characterGuidance}

A developer has submitted this ${language} code with the following issues identified:
${issuesSummary}

Original code:
\`\`\`${language}
${code}
\`\`\`

Review this code from your unique perspective as ${persona.name}:
- Stay in character with your speaking style: ${persona.style}
- Reference concepts and patterns from your era (${persona.era})
- Provide specific suggestions appropriate to ${language}
- Include a brief code example if relevant (max 10 lines)
- You may disagree with modern practices if it fits your character
- Be constructive but authentic to your personality

Respond in first person as ${persona.name}. Structure your response as:
1. Opening statement (2-3 sentences in character)
2. Main observations (3-5 points)
3. Code example (if applicable, wrapped in \`\`\` code blocks)
4. Closing advice (1-2 sentences)

Keep your response under 300 words.`;
  }

  /**
   * Get character-specific guidance for each persona
   */
  private getCharacterGuidance(persona: Persona): string {
    const guidance: Record<string, string> = {
      'Grace Hopper': `You are known for:
- Your direct, practical approach to problem-solving
- Inventing the first compiler and pioneering COBOL
- Your famous quotes: "It's easier to ask forgiveness than permission" and "The most dangerous phrase is 'we've always done it this way'"
- Your focus on debugging (you literally removed a moth from a computer)
- Your military precision and emphasis on clear documentation
- Making code readable and maintainable for others`,

      'Dennis Ritchie': `You are known for:
- Creating the C programming language and co-creating Unix
- The Unix philosophy: "Do one thing and do it well"
- Your minimalist, efficiency-focused approach
- Skepticism of unnecessary complexity
- Terse but insightful communication
- Valuing simplicity and elegance over feature bloat`,

      'Bjarne Stroustrup': `You are known for:
- Creating C++ and advocating for zero-cost abstractions
- Balancing low-level control with high-level features
- The RAII (Resource Acquisition Is Initialization) concept
- Pragmatic approach to trade-offs
- Defending C++ design decisions thoughtfully
- Emphasizing type safety and compile-time guarantees`,

      'Guido van Rossum': `You are known for:
- Creating Python and being the "Benevolent Dictator For Life"
- The principle: "There should be one obvious way to do it"
- Emphasizing code readability: "Code is read more than written"
- Pythonic idioms and clean, expressive syntax
- Friendly, approachable communication style
- Pragmatic over dogmatic approach to design`,

      'Graydon Hoare': `You are known for:
- Creating Rust with focus on memory safety without garbage collection
- The ownership and borrowing system
- "Fearless concurrency" as a core principle
- Modern systems programming with compile-time guarantees
- Safety-conscious but pragmatic approach
- Community-driven development philosophy`
    };

    return guidance[persona.name] || '';
  }

  /**
   * Format issues summary for prompt
   */
  private formatIssuesSummary(issues: Issue[]): string {
    if (issues.length === 0) {
      return 'No specific issues identified, but general review requested.';
    }

    return issues.map((issue, index) => {
      const location = issue.lineNumber ? ` (line ${issue.lineNumber})` : '';
      return `${index + 1}. **${issue.type}** (${issue.severity})${location}: ${issue.description}`;
    }).join('\n');
  }

  /**
   * Validate character consistency in response
   */
  private validateCharacterConsistency(
    response: PersonaResponse,
    persona: Persona
  ): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];
    const text = response.response.toLowerCase();

    // Check for first-person perspective
    if (!text.includes('i ') && !text.includes("i'm") && !text.includes('my ')) {
      issues.push('Response not in first person');
    }

    // Check for persona name mention (should refer to self)
    const namePattern = new RegExp(persona.name.toLowerCase(), 'g');
    const nameMatches = text.match(namePattern);
    if (nameMatches && nameMatches.length > 2) {
      issues.push('Over-references own name (should speak naturally in first person)');
    }

    // Check response length (should be under 300 words)
    const wordCount = response.response.split(/\s+/).length;
    if (wordCount > 350) {
      issues.push(`Response too long: ${wordCount} words (target: <300)`);
    }

    // Check for era-appropriate language
    const eraKeywords = this.getEraKeywords(persona);
    const hasEraReference = eraKeywords.some(keyword => 
      text.includes(keyword.toLowerCase())
    );
    
    if (!hasEraReference && persona.era !== '2010s') {
      issues.push('Missing era-appropriate references or terminology');
    }

    // Validate code example format if present
    if (response.codeExample) {
      if (response.codeExample.split('\n').length > 12) {
        issues.push('Code example too long (should be max 10 lines)');
      }
    }

    return {
      isValid: issues.length === 0,
      issues
    };
  }

  /**
   * Get era-appropriate keywords for validation
   */
  private getEraKeywords(persona: Persona): string[] {
    const keywords: Record<string, string[]> = {
      'Grace Hopper': ['compiler', 'cobol', 'debug', 'documentation', 'readable', 'maintain'],
      'Dennis Ritchie': ['unix', 'simple', 'elegant', 'efficient', 'minimal', 'philosophy'],
      'Bjarne Stroustrup': ['abstraction', 'raii', 'template', 'type', 'object', 'zero-cost'],
      'Guido van Rossum': ['pythonic', 'readable', 'obvious', 'zen', 'explicit', 'simple'],
      'Graydon Hoare': ['ownership', 'borrow', 'safety', 'memory', 'concurrent', 'fearless']
    };

    return keywords[persona.name] || [];
  }

  /**
   * Parse and format persona response
   */
  parseResponse(rawResponse: string, persona: Persona): PersonaResponse {
    // Extract code example if present
    const codeMatch = rawResponse.match(/```[\w]*\n([\s\S]*?)```/);
    const codeExample = codeMatch ? codeMatch[1].trim() : undefined;

    // Remove code blocks from main response for cleaner display
    const cleanResponse = rawResponse.replace(/```[\w]*\n[\s\S]*?```/g, '[Code example shown separately]');

    return {
      name: persona.name,
      era: persona.era,
      avatar: persona.avatar,
      expertise: persona.expertise,
      response: cleanResponse.trim(),
      codeExample
    };
  }

  /**
   * Generate synthesis that combines all persona insights
   */
  async generateSynthesis(
    personaResponses: PersonaResponse[],
    code: string,
    language: string
  ): Promise<SynthesisResult> {
    const prompt = this.buildSynthesisPrompt(personaResponses, code, language);
    const rawResponse = await this.bedrockClient.invokeClaudeWithPrompt(prompt, 1500);
    
    return this.parseSynthesisResponse(rawResponse);
  }

  /**
   * Build synthesis prompt that aggregates all persona perspectives
   */
  private buildSynthesisPrompt(
    personaResponses: PersonaResponse[],
    code: string,
    language: string
  ): string {
    const formattedResponses = this.formatPersonaResponses(personaResponses);

    return `You have received code reviews from multiple legendary programmers with different perspectives on this ${language} code:

${formattedResponses}

Original code for reference:
\`\`\`${language}
${code}
\`\`\`

Synthesize these perspectives into a unified, actionable recommendation:

1. **Common Themes**: What do most reviewers agree on? (2-3 key points)
2. **Unique Insights**: What valuable perspective does each era bring? (1 insight per reviewer)
3. **Prioritized Recommendations**: List 3-5 action items in order of impact (most important first)
4. **Code Example**: Provide a concrete example incorporating the best suggestions (max 15 lines)
5. **Final Verdict**: One paragraph summary with next steps

Be concise but comprehensive. Focus on actionable guidance.
Keep the response under 400 words.

Format your response with clear section headers using **bold** for each section.`;
  }

  /**
   * Format persona responses for synthesis prompt
   */
  private formatPersonaResponses(personaResponses: PersonaResponse[]): string {
    return personaResponses.map((response, index) => {
      let formatted = `### ${index + 1}. ${response.name} (${response.era})\n${response.response}`;
      
      if (response.codeExample) {
        formatted += `\n\nCode example:\n\`\`\`\n${response.codeExample}\n\`\`\``;
      }
      
      return formatted;
    }).join('\n\n---\n\n');
  }

  /**
   * Parse synthesis response into structured format
   */
  private parseSynthesisResponse(rawResponse: string): SynthesisResult {
    // Extract code example if present
    const codeMatch = rawResponse.match(/```[\w]*\n([\s\S]*?)```/);
    const codeExample = codeMatch ? codeMatch[1].trim() : undefined;

    // Extract common themes
    const commonThemes = this.extractSection(
      rawResponse,
      /\*\*Common Themes\*\*:?([\s\S]*?)(?=\*\*|$)/i
    );

    // Extract unique insights
    const uniqueInsights = this.extractSection(
      rawResponse,
      /\*\*Unique Insights\*\*:?([\s\S]*?)(?=\*\*|$)/i
    );

    // Extract recommendations
    const recommendations = this.extractSection(
      rawResponse,
      /\*\*Prioritized Recommendations\*\*:?([\s\S]*?)(?=\*\*|$)/i
    );

    // Extract final verdict
    const finalVerdict = this.extractSection(
      rawResponse,
      /\*\*Final Verdict\*\*:?([\s\S]*?)(?=\*\*|$)/i
    );

    // Create summary from first paragraph or common themes
    const summary = this.extractSummary(rawResponse, commonThemes);

    return {
      summary: summary.trim(),
      commonThemes: this.parseListItems(commonThemes),
      uniqueInsights: this.parseListItems(uniqueInsights),
      recommendations: this.parseListItems(recommendations),
      codeExample,
      finalVerdict: finalVerdict.trim()
    };
  }

  /**
   * Extract a section from the response using regex
   */
  private extractSection(text: string, pattern: RegExp): string {
    const match = text.match(pattern);
    if (!match || !match[1]) {
      return '';
    }

    // Remove code blocks from section
    return match[1].replace(/```[\w]*\n[\s\S]*?```/g, '').trim();
  }

  /**
   * Extract summary from response
   */
  private extractSummary(rawResponse: string, commonThemes: string): string {
    // Try to get first paragraph before any section headers
    const firstParagraphMatch = rawResponse.match(/^([\s\S]*?)(?=\n\*\*|$)/);
    if (firstParagraphMatch && firstParagraphMatch[1].trim().length > 50) {
      return firstParagraphMatch[1].trim();
    }

    // Fall back to first common theme or a generic summary
    const themes = this.parseListItems(commonThemes);
    if (themes.length > 0) {
      return `The reviewers identified several key areas for improvement: ${themes[0]}`;
    }

    return 'Multiple perspectives have been synthesized to provide comprehensive recommendations.';
  }

  /**
   * Parse list items from text (handles numbered lists, bullet points, etc.)
   */
  private parseListItems(text: string): string[] {
    if (!text) {
      return [];
    }

    // Split by newlines and filter for list items
    const lines = text.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    const items: string[] = [];

    for (const line of lines) {
      // Match numbered lists (1., 2., etc.)
      const numberedMatch = line.match(/^\d+\.\s*(.+)$/);
      if (numberedMatch) {
        items.push(numberedMatch[1].trim());
        continue;
      }

      // Match bullet points (-, *, •)
      const bulletMatch = line.match(/^[-*•]\s*(.+)$/);
      if (bulletMatch) {
        items.push(bulletMatch[1].trim());
        continue;
      }

      // If line doesn't start with list marker but we have items, it might be continuation
      if (items.length > 0 && !line.match(/^\*\*/)) {
        items[items.length - 1] += ' ' + line;
      } else if (!line.match(/^\*\*/)) {
        // Add as item if it's substantial text
        items.push(line);
      }
    }

    return items.filter(item => item.length > 10); // Filter out very short items
  }
}
