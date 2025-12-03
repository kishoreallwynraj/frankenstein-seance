# Node.js + TypeScript Conventions

## Project Setup
- Use Node.js 20+
- Use TypeScript with strict mode
- Use Express for web framework
- Use ESLint and Prettier for code quality
- Use Jest for testing

## Project Structure
```
service/
├── src/
│   ├── index.ts
│   ├── app.ts
│   ├── routes/
│   │   └── analyze.ts
│   ├── services/
│   │   └── analyzer.ts
│   ├── models/
│   │   └── types.ts
│   └── utils/
│       └── helpers.ts
├── tests/
│   └── analyzer.test.ts
├── package.json
├── tsconfig.json
└── Dockerfile
```

## Express Application

### Basic Setup
```typescript
import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

const app: Express = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan('combined'));

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;
```

### Type Definitions
```typescript
// models/types.ts
export interface Issue {
  type: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  lineNumber?: number;
}

export interface AnalysisRequest {
  code: string;
  language: string;
  issues: Issue[];
}

export interface AnalysisResponse {
  service: 'nodejs';
  insights: string[];
  suggestions: string[];
  codeExample?: string;
}

export interface ErrorResponse {
  error: string;
  details?: unknown;
}
```

### Routes
```typescript
// routes/analyze.ts
import { Router, Request, Response } from 'express';
import { AnalysisRequest, AnalysisResponse } from '../models/types';
import { CodeAnalyzer } from '../services/analyzer';

const router = Router();
const analyzer = new CodeAnalyzer();

router.post('/analyze', async (req: Request, res: Response) => {
  try {
    const request: AnalysisRequest = req.body;
    
    // Validation
    if (!request.code || !request.language) {
      return res.status(400).json({ 
        error: 'Missing required fields: code, language' 
      });
    }
    
    const result: AnalysisResponse = await analyzer.analyze(
      request.code,
      request.issues
    );
    
    res.json(result);
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: 'Analysis failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'healthy', service: 'nodejs-analysis' });
});

export default router;
```

## Code Analysis

### Analyzer Service
```typescript
// services/analyzer.ts
import { parse } from '@babel/parser';
import traverse from '@babel/traverse';
import { ESLint } from 'eslint';
import { AnalysisResponse, Issue } from '../models/types';

export class CodeAnalyzer {
  private eslint: ESLint;
  
  constructor() {
    this.eslint = new ESLint({
      useEslintrc: false,
      overrideConfig: {
        parserOptions: {
          ecmaVersion: 2022,
          sourceType: 'module'
        },
        rules: {
          'no-unused-vars': 'warn',
          'no-console': 'warn'
        }
      }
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
      
      // Traverse AST
      traverse(ast, {
        FunctionDeclaration(path) {
          insights.push(`Found function: ${path.node.id?.name}`);
        },
        ArrowFunctionExpression(path) {
          insights.push('Found arrow function');
        },
        CallExpression(path) {
          if (path.node.callee.type === 'Identifier' && 
              path.node.callee.name === 'console') {
            suggestions.push('Consider using a proper logging library');
          }
        }
      });
      
      // Run ESLint
      const lintResults = await this.eslint.lintText(code);
      for (const result of lintResults) {
        for (const message of result.messages) {
          insights.push(`ESLint: ${message.message} (line ${message.line})`);
        }
      }
      
      return {
        service: 'nodejs',
        insights,
        suggestions
      };
    } catch (error) {
      throw new Error(`Analysis failed: ${error}`);
    }
  }
}
```

## Async Patterns

### Promises and Async/Await
```typescript
async function fetchData(url: string): Promise<Data> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
}

async function processMultiple(urls: string[]): Promise<Data[]> {
  const results = await Promise.allSettled(
    urls.map(url => fetchData(url))
  );
  
  return results
    .filter((r): r is PromiseFulfilledResult<Data> => r.status === 'fulfilled')
    .map(r => r.value);
}
```

### Error Handling
```typescript
class AnalysisError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AnalysisError';
  }
}

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AnalysisError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code
    });
  }
  
  console.error('Unexpected error:', err);
  res.status(500).json({ error: 'Internal server error' });
});
```

## Testing

### Jest Configuration
```typescript
// jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  collectCoverageFrom: ['src/**/*.ts'],
  coveragePathIgnorePatterns: ['/node_modules/']
};
```

### Unit Tests
```typescript
// tests/analyzer.test.ts
import { CodeAnalyzer } from '../src/services/analyzer';

describe('CodeAnalyzer', () => {
  let analyzer: CodeAnalyzer;
  
  beforeEach(() => {
    analyzer = new CodeAnalyzer();
  });
  
  it('should analyze JavaScript code', async () => {
    const code = 'function hello() { console.log("world"); }';
    const result = await analyzer.analyze(code, []);
    
    expect(result.service).toBe('nodejs');
    expect(result.insights).toBeInstanceOf(Array);
    expect(result.suggestions).toBeInstanceOf(Array);
  });
  
  it('should handle invalid code', async () => {
    const code = 'function hello() {';
    await expect(analyzer.analyze(code, [])).rejects.toThrow();
  });
});
```

### Integration Tests
```typescript
import request from 'supertest';
import app from '../src/app';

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
  });
  
  it('should return 400 for missing fields', async () => {
    const response = await request(app)
      .post('/analyze')
      .send({});
    
    expect(response.status).toBe(400);
  });
});
```

## Logging
```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Usage
logger.info('Analysis started', { language: 'javascript' });
logger.error('Analysis failed', { error: error.message });
```

## Best Practices
- Use TypeScript strict mode
- Use async/await over callbacks
- Handle errors properly
- Use environment variables for configuration
- Write comprehensive tests
- Use ESLint and Prettier
- Use proper logging
- Validate input data
- Use dependency injection
- Follow SOLID principles
