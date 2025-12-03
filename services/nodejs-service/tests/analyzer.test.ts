import { CodeAnalyzer } from '../src/services/analyzer';
import { Issue } from '../src/models/types';

describe('CodeAnalyzer', () => {
  let analyzer: CodeAnalyzer;
  
  beforeEach(() => {
    analyzer = new CodeAnalyzer();
  });
  
  describe('analyze', () => {
    it('should analyze simple JavaScript code', async () => {
      const code = 'function hello() { console.log("world"); }';
      const result = await analyzer.analyze(code, []);
      
      expect(result.service).toBe('nodejs');
      expect(result.insights).toBeInstanceOf(Array);
      expect(result.suggestions).toBeInstanceOf(Array);
      expect(result.insights.length).toBeGreaterThan(0);
    });
    
    it('should detect function declarations', async () => {
      const code = 'function myFunction() { return 42; }';
      const result = await analyzer.analyze(code, []);
      
      const hasFunctionInsight = result.insights.some(
        insight => insight.includes('myFunction')
      );
      expect(hasFunctionInsight).toBe(true);
    });
    
    it('should detect arrow functions', async () => {
      const code = 'const add = (a, b) => a + b;';
      const result = await analyzer.analyze(code, []);
      
      const hasArrowFunction = result.insights.some(
        insight => insight.includes('arrow function')
      );
      expect(hasArrowFunction).toBe(true);
    });
    
    it('should detect async functions', async () => {
      const code = 'async function fetchData() { return await fetch("/api"); }';
      const result = await analyzer.analyze(code, []);
      
      const hasAsyncInsight = result.insights.some(
        insight => insight.includes('async')
      );
      expect(hasAsyncInsight).toBe(true);
    });
    
    it('should suggest using logging library instead of console', async () => {
      const code = 'console.log("debug message");';
      const result = await analyzer.analyze(code, []);
      
      const hasConsoleSuggestion = result.suggestions.some(
        suggestion => suggestion.includes('logging library')
      );
      expect(hasConsoleSuggestion).toBe(true);
    });
    
    it('should detect var usage and suggest const/let', async () => {
      const code = 'var x = 10;';
      const result = await analyzer.analyze(code, []);
      
      const hasVarSuggestion = result.suggestions.some(
        suggestion => suggestion.includes('const or let')
      );
      expect(hasVarSuggestion).toBe(true);
    });
    
    it('should detect eval usage as critical security risk', async () => {
      const code = 'eval("console.log(1)");';
      const result = await analyzer.analyze(code, []);
      
      const hasEvalWarning = result.suggestions.some(
        suggestion => suggestion.includes('eval') && suggestion.includes('CRITICAL')
      );
      expect(hasEvalWarning).toBe(true);
    });
    
    it('should detect SQL injection vulnerabilities', async () => {
      const code = 'const query = "SELECT * FROM users WHERE id = " + userId;';
      const result = await analyzer.analyze(code, []);
      
      const hasSQLInjection = result.suggestions.some(
        suggestion => suggestion.includes('SQL injection')
      );
      expect(hasSQLInjection).toBe(true);
    });
    
    it('should detect hardcoded secrets', async () => {
      const code = 'const apiKey = "sk-1234567890abcdef";';
      const result = await analyzer.analyze(code, []);
      
      const hasSecretWarning = result.suggestions.some(
        suggestion => suggestion.includes('hardcoded secret')
      );
      expect(hasSecretWarning).toBe(true);
    });
    
    it('should detect try-catch blocks', async () => {
      const code = `
        try {
          riskyOperation();
        } catch (error) {
          console.error(error);
        }
      `;
      const result = await analyzer.analyze(code, []);
      
      const hasTryCatch = result.insights.some(
        insight => insight.includes('try-catch')
      );
      expect(hasTryCatch).toBe(true);
    });
    
    it('should suggest async file operations', async () => {
      const code = 'const data = fs.readFileSync("file.txt");';
      const result = await analyzer.analyze(code, []);
      
      const hasAsyncSuggestion = result.suggestions.some(
        suggestion => suggestion.includes('async file operations')
      );
      expect(hasAsyncSuggestion).toBe(true);
    });
    
    it('should handle TypeScript code', async () => {
      const code = `
        interface User {
          name: string;
          age: number;
        }
        
        function greet(user: User): string {
          return \`Hello, \${user.name}\`;
        }
      `;
      const result = await analyzer.analyze(code, []);
      
      expect(result.service).toBe('nodejs');
      expect(result.insights.length).toBeGreaterThan(0);
    });
    
    it('should handle JSX code', async () => {
      const code = `
        function Component() {
          return <div>Hello World</div>;
        }
      `;
      const result = await analyzer.analyze(code, []);
      
      expect(result.service).toBe('nodejs');
      expect(result.insights.length).toBeGreaterThan(0);
    });
    
    it('should handle invalid code gracefully', async () => {
      const code = 'function hello() {';
      
      await expect(analyzer.analyze(code, [])).rejects.toThrow();
    });
    
    it('should generate code examples for callback hell', async () => {
      const issues: Issue[] = [{
        type: 'callback_hell',
        description: 'Nested callbacks detected',
        severity: 'medium'
      }];
      
      const result = await analyzer.analyze('function test() {}', issues);
      
      expect(result.codeExample).toBeDefined();
      expect(result.codeExample).toContain('async/await');
    });
    
    it('should generate code examples for security issues', async () => {
      const issues: Issue[] = [{
        type: 'security',
        description: 'SQL injection vulnerability',
        severity: 'critical'
      }];
      
      const result = await analyzer.analyze('function test() {}', issues);
      
      expect(result.codeExample).toBeDefined();
      expect(result.codeExample).toContain('parameterized');
    });
    
    it('should detect Promise without catch', async () => {
      const code = 'fetch("/api").then(res => res.json());';
      const result = await analyzer.analyze(code, []);
      
      const hasPromiseSuggestion = result.suggestions.some(
        suggestion => suggestion.includes('.catch(')
      );
      expect(hasPromiseSuggestion).toBe(true);
    });
    
    it('should detect command injection', async () => {
      const code = 'exec("ls " + userInput);';
      const result = await analyzer.analyze(code, []);
      
      const hasCommandInjection = result.suggestions.some(
        suggestion => suggestion.includes('command injection')
      );
      expect(hasCommandInjection).toBe(true);
    });
  });
});
