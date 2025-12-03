/**
 * AWS Bedrock client for Claude API interactions
 */

import {
  BedrockRuntimeClient,
  InvokeModelCommand,
  InvokeModelCommandInput
} from '@aws-sdk/client-bedrock-runtime';
import { InitialAnalysis, PersonaResponse, SynthesisResult, Persona, Issue } from '../types';

export class BedrockClient {
  private client: BedrockRuntimeClient;
  private modelId: string;

  constructor(region: string = 'us-east-1') {
    this.client = new BedrockRuntimeClient({ region });
    this.modelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0';
  }

  /**
   * Perform initial code analysis to identify issues
   */
  async analyzeCode(code: string, language: string): Promise<InitialAnalysis> {
    const prompt = this.buildAnalysisPrompt(code, language);
    const response = await this.invokeClaude(prompt, 1500);

    try {
      // Parse JSON response
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error('No JSON array found in response');
      }

      const issues = JSON.parse(jsonMatch[0]) as Issue[];
      
      return {
        issues,
        summary: `Found ${issues.length} issue(s) in ${language} code`
      };
    } catch (error) {
      console.error('Failed to parse initial analysis:', error);
      // Return empty analysis on parse failure
      return {
        issues: [],
        summary: 'Analysis completed but no specific issues identified'
      };
    }
  }

  /**
   * Generate persona-specific response
   */
  async generatePersonaResponse(
    persona: Persona,
    code: string,
    language: string,
    issues: Issue[]
  ): Promise<PersonaResponse> {
    const prompt = this.buildPersonaPrompt(persona, code, language, issues);
    const response = await this.invokeClaude(prompt, 1000);

    // Extract code example if present
    const codeMatch = response.match(/```[\w]*\n([\s\S]*?)```/);
    const codeExample = codeMatch ? codeMatch[1].trim() : undefined;

    return {
      name: persona.name,
      era: persona.era,
      avatar: persona.avatar,
      expertise: persona.expertise,
      response,
      codeExample
    };
  }

  /**
   * Generate synthesis from all persona responses
   */
  async generateSynthesis(
    personaResponses: PersonaResponse[],
    polyglotInsights: Array<{ service: string; insights: string[]; suggestions: string[] }>
  ): Promise<SynthesisResult> {
    const prompt = this.buildSynthesisPrompt(personaResponses, polyglotInsights);
    const response = await this.invokeClaude(prompt, 1500);

    // Parse structured response
    const codeMatch = response.match(/```[\w]*\n([\s\S]*?)```/);
    const codeExample = codeMatch ? codeMatch[1].trim() : undefined;

    // Extract sections (simple parsing)
    const commonThemes = this.extractSection(response, 'Common Themes', 'Unique Insights');
    const uniqueInsights = this.extractSection(response, 'Unique Insights', 'Prioritized Recommendations');
    const recommendations = this.extractSection(response, 'Prioritized Recommendations', 'Final Verdict');
    const finalVerdict = this.extractSection(response, 'Final Verdict', '```') || response.split('Final Verdict')[1]?.trim() || '';

    return {
      summary: response.substring(0, 200) + '...',
      commonThemes: this.parseListItems(commonThemes),
      uniqueInsights: this.parseListItems(uniqueInsights),
      recommendations: this.parseListItems(recommendations),
      codeExample,
      finalVerdict: finalVerdict.substring(0, 500)
    };
  }

  /**
   * Public method to invoke Claude with a custom prompt
   */
  async invokeClaudeWithPrompt(prompt: string, maxTokens: number = 1000): Promise<string> {
    return this.invokeClaude(prompt, maxTokens);
  }

  /**
   * Invoke Claude model via Bedrock
   */
  private async invokeClaude(prompt: string, maxTokens: number = 1000): Promise<string> {
    const input: InvokeModelCommandInput = {
      modelId: this.modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: maxTokens,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7
      })
    };

    const command = new InvokeModelCommand(input);
    const response = await this.client.send(command);
    
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    return responseBody.content[0].text;
  }

  /**
   * Build initial analysis prompt
   */
  private buildAnalysisPrompt(code: string, language: string): string {
    return `You are an expert code reviewer. Analyze the following ${language} code and identify:
1. Bugs and errors
2. Security vulnerabilities
3. Performance issues
4. Code smells and anti-patterns
5. Opportunities for improvement

Code:
${code}

Provide a structured analysis as a JSON array with this format:
[
  {
    "type": "bug|security|performance|code_smell",
    "description": "Clear description of the issue",
    "severity": "low|medium|high|critical",
    "lineNumber": 10,
    "suggestedFix": "How to fix this issue"
  }
]

Return ONLY the JSON array, no additional text.`;
  }

  /**
   * Build persona-specific prompt
   */
  private buildPersonaPrompt(
    persona: Persona,
    code: string,
    language: string,
    issues: Issue[]
  ): string {
    const issuesSummary = issues.length > 0 
      ? issues.map((i, idx) => {
          const location = i.lineNumber ? ` (line ${i.lineNumber})` : '';
          return `${idx + 1}. **${i.type}** (${i.severity})${location}: ${i.description}`;
        }).join('\n')
      : 'No specific issues identified, but general review requested.';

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
   * Build synthesis prompt
   */
  private buildSynthesisPrompt(
    personaResponses: PersonaResponse[],
    polyglotInsights: Array<{ service: string; insights: string[]; suggestions: string[] }>
  ): string {
    const personaText = personaResponses.map(p => 
      `**${p.name} (${p.era}):**\n${p.response}\n`
    ).join('\n');

    const polyglotText = polyglotInsights.map(p =>
      `**${p.service} Service:**\nInsights: ${p.insights.join(', ')}\nSuggestions: ${p.suggestions.join(', ')}\n`
    ).join('\n');

    return `You have received code reviews from multiple legendary programmers and polyglot analysis services:

**Persona Reviews:**
${personaText}

**Polyglot Service Analysis:**
${polyglotText}

Synthesize these perspectives into a unified, actionable recommendation:

1. **Common Themes**: What do most reviewers agree on?
2. **Unique Insights**: What valuable perspective does each era bring?
3. **Prioritized Recommendations**: List 3-5 action items in order of impact
4. **Code Example**: Provide a concrete example incorporating the best suggestions (max 15 lines)
5. **Final Verdict**: One paragraph summary with next steps

Be concise but comprehensive. Focus on actionable guidance.
Keep the response under 400 words.`;
  }

  /**
   * Extract section from response
   */
  private extractSection(text: string, startMarker: string, endMarker: string): string {
    const startIndex = text.indexOf(startMarker);
    if (startIndex === -1) return '';

    const endIndex = text.indexOf(endMarker, startIndex);
    if (endIndex === -1) return text.substring(startIndex + startMarker.length).trim();

    return text.substring(startIndex + startMarker.length, endIndex).trim();
  }

  /**
   * Parse list items from text
   */
  private parseListItems(text: string): string[] {
    const lines = text.split('\n');
    return lines
      .filter(line => line.trim().match(/^[-*\d.]/))
      .map(line => line.replace(/^[-*\d.]\s*/, '').trim())
      .filter(line => line.length > 0);
  }
}
