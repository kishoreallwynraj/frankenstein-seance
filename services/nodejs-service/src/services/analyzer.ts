import { parse } from '@babel/parser';
import traverse from '@babel/traverse';
import { ESLint } from 'eslint';
import { AnalysisResponse, Issue, SecurityIssue } from '../models/types';

export class CodeAnalyzer {
  private eslint: ESLint;
  
  constructor() {
    this.eslint = new ESLint({
      baseConfig: {
        parserOptions: {
          ecmaVersion: 2022,
          sourceType: 'module'
        },
        rules: {
          'no-unused-vars': 'warn',
          'no-console': 'warn',
          'no-eval': 'error',
          'no-implied-eval': 'error',
          'prefer-const': 'warn',
          'no-var': 'warn'
        }
      } as any
    });
  }
  
  async analyze(code: string, issues: Issue[]): Promise<AnalysisResponse> {
    const insights: string[] = [];
    const suggestions: string[] = [];
    
    try {
      // Parse with Babel
      const ast = parse(code, {
        sourceType: 'module',
        plugins: ['typescript', 'jsx']
      });
      
      // Traverse AST for insights
      traverse(ast, {
        FunctionDeclaration: (path) => {
          const name = path.node.id?.name || 'anonymous';
          insights.push(`Found function declaration: ${name}`);
          
          // Check for async patterns
          if (path.node.async) {
            insights.push(`Function ${name} uses async/await`);
          }
        },
        
        ArrowFunctionExpression: (path) => {
          insights.push('Found arrow function');
          
          if (path.node.async) {
            insights.push('Arrow function uses async/await');
          }
        },
        
        CallExpression: (path) => {
          // Check for console usage
          if (
            path.node.callee.type === 'MemberExpression' &&
            path.node.callee.object.type === 'Identifier' &&
            path.node.callee.object.name === 'console'
          ) {
            suggestions.push('Consider using a proper logging library instead of console');
          }
          
          // Check for eval usage
          if (
            path.node.callee.type === 'Identifier' &&
            path.node.callee.name === 'eval'
          ) {
            suggestions.push('CRITICAL: Avoid using eval() - major security risk');
          }
        },
        
        VariableDeclaration: (path) => {
          if (path.node.kind === 'var') {
            suggestions.push('Use const or let instead of var for better scoping');
          }
        },
        
        TryStatement: (path) => {
          insights.push('Found try-catch block for error handling');
          
          if (!path.node.handler) {
            suggestions.push('Try statement should have a catch block');
          }
        }
      });
      
      // Analyze async/await patterns
      this.analyzeAsyncPatterns(code, suggestions);
      
      // Check for security issues
      const securityIssues = this.checkSecurity(code);
      securityIssues.forEach(issue => {
        suggestions.push(`SECURITY: ${issue.description}`);
      });
      
      // Run ESLint
      const lintResults = await this.eslint.lintText(code);
      for (const result of lintResults) {
        for (const message of result.messages) {
          insights.push(`ESLint ${message.severity === 2 ? 'error' : 'warning'}: ${message.message} (line ${message.line})`);
        }
      }
      
      // Add Node.js specific suggestions
      this.addNodeJsSuggestions(code, suggestions);
      
      return {
        service: 'nodejs',
        insights,
        suggestions,
        codeExample: this.generateCodeExample(issues)
      };
    } catch (error) {
      throw new Error(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  private analyzeAsyncPatterns(code: string, suggestions: string[]): void {
    // Check for callback hell
    const callbackDepth = (code.match(/function\s*\([^)]*\)\s*{[^}]*function/g) || []).length;
    if (callbackDepth > 2) {
      suggestions.push('Consider refactoring nested callbacks to async/await or Promises');
    }
    
    // Check for Promise without catch
    if (code.includes('.then(') && !code.includes('.catch(')) {
      suggestions.push('Add .catch() to Promise chains for proper error handling');
    }
    
    // Check for unhandled Promise rejections
    if (code.includes('new Promise') && !code.includes('reject')) {
      suggestions.push('Ensure Promises handle rejection cases');
    }
  }
  
  private checkSecurity(code: string): SecurityIssue[] {
    const issues: SecurityIssue[] = [];
    
    // Check for SQL injection patterns
    if (code.match(/query\s*\([^)]*\+[^)]*\)/) || code.match(/SELECT.*\+/)) {
      issues.push({
        type: 'sql_injection',
        description: 'Potential SQL injection - use parameterized queries',
        severity: 'critical'
      });
    }
    
    // Check for command injection
    if (code.match(/exec\s*\([^)]*\+[^)]*\)/) || code.match(/spawn\s*\([^)]*\+[^)]*\)/)) {
      issues.push({
        type: 'command_injection',
        description: 'Potential command injection - sanitize user input',
        severity: 'critical'
      });
    }
    
    // Check for unsafe regex
    if (code.match(/new RegExp\([^)]*\+[^)]*\)/)) {
      issues.push({
        type: 'regex_dos',
        description: 'Potential ReDoS attack - validate regex patterns',
        severity: 'high'
      });
    }
    
    // Check for hardcoded secrets
    if (code.match(/(password|secret|api[_-]?key|token)\s*=\s*['"][^'"]+['"]/i)) {
      issues.push({
        type: 'hardcoded_secret',
        description: 'Potential hardcoded secret - use environment variables',
        severity: 'high'
      });
    }
    
    return issues;
  }
  
  private addNodeJsSuggestions(code: string, suggestions: string[]): void {
    // Check for synchronous file operations
    if (code.includes('readFileSync') || code.includes('writeFileSync')) {
      suggestions.push('Consider using async file operations (readFile, writeFile) for better performance');
    }
    
    // Check for missing error handling in callbacks
    if (code.match(/function\s*\([^)]*err[^)]*\)\s*{[^}]*}/) && !code.includes('if (err)')) {
      suggestions.push('Always check for errors in callback functions');
    }
    
    // Check for Express middleware patterns
    if (code.includes('req') && code.includes('res') && !code.includes('next')) {
      suggestions.push('Express middleware should include next parameter for proper flow control');
    }
  }
  
  private generateCodeExample(issues: Issue[]): string | undefined {
    if (issues.length === 0) return undefined;
    
    // Generate example based on first issue
    const firstIssue = issues[0];
    
    if (firstIssue.type === 'callback_hell') {
      return `// Instead of nested callbacks:
getData((err, data) => {
  processData(data, (err, result) => {
    saveResult(result, (err) => {
      console.log('Done');
    });
  });
});

// Use async/await:
async function handleData() {
  const data = await getData();
  const result = await processData(data);
  await saveResult(result);
  console.log('Done');
}`;
    }
    
    if (firstIssue.type === 'security') {
      return `// Instead of string concatenation:
const query = "SELECT * FROM users WHERE id = " + userId;

// Use parameterized queries:
const query = "SELECT * FROM users WHERE id = ?";
db.query(query, [userId]);`;
    }
    
    return undefined;
  }
}
