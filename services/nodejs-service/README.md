# Node.js Analysis Service

Node.js/JavaScript/TypeScript code analysis service for Frankenstein's Séance. This service provides JavaScript ecosystem perspective on code quality, security, and best practices.

## Features

- **AST Parsing**: Uses Babel parser to analyze JavaScript/TypeScript code structure
- **ESLint Integration**: Runs ESLint for code quality checks
- **Async Pattern Analysis**: Detects callback hell, Promise patterns, and async/await usage
- **Security Scanning**: Identifies SQL injection, command injection, hardcoded secrets, and other vulnerabilities
- **Node.js Best Practices**: Suggests improvements for file operations, error handling, and Express patterns

## API Endpoints

### POST /analyze

Analyzes JavaScript/TypeScript code and returns insights and suggestions.

**Request:**
```json
{
  "code": "function hello() { console.log('world'); }",
  "language": "javascript",
  "issues": [
    {
      "type": "performance",
      "description": "Slow function",
      "severity": "medium",
      "lineNumber": 1
    }
  ]
}
```

**Response:**
```json
{
  "service": "nodejs",
  "insights": [
    "Found function declaration: hello",
    "ESLint warning: Unexpected console statement (line 1)"
  ],
  "suggestions": [
    "Consider using a proper logging library instead of console"
  ],
  "codeExample": "// Example code improvement..."
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "nodejs-analysis",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Dependencies

### Production Dependencies
- **express** (^4.18.2) - Web framework
- **cors** (^2.8.5) - CORS middleware
- **helmet** (^7.1.0) - Security headers middleware
- **morgan** (^1.10.0) - HTTP request logger
- **@babel/parser** (^7.23.6) - JavaScript/TypeScript AST parser
- **@babel/traverse** (^7.23.6) - AST traversal utilities
- **@babel/types** (^7.23.6) - AST node type definitions
- **eslint** (^8.56.0) - JavaScript/TypeScript linter
- **@typescript-eslint/parser** (^6.19.0) - TypeScript parser for ESLint
- **@typescript-eslint/eslint-plugin** (^6.19.0) - TypeScript-specific ESLint rules

### Development Dependencies
- **typescript** (^5.3.3) - TypeScript compiler
- **ts-node** (^10.9.2) - TypeScript execution for development
- **jest** (^29.7.0) - Testing framework
- **ts-jest** (^29.1.1) - Jest TypeScript preprocessor
- **supertest** (^6.3.4) - HTTP assertion library for testing
- Type definitions for all dependencies

## Installation

```bash
npm install
```

## Development

```bash
# Run in development mode (with ts-node)
npm run dev

# Run tests with coverage
npm test

# Run tests in watch mode
npm run test:watch

# Build TypeScript to JavaScript
npm run build

# Lint code
npm run lint
```

## Production

```bash
# Build TypeScript
npm run build

# Start compiled JavaScript
npm start
```

## Docker

```bash
# Build image
docker build -t nodejs-analysis-service .

# Run container
docker run -p 8002:8002 nodejs-analysis-service

# Test
curl http://localhost:8002/health
```

## Analysis Capabilities

### Code Structure Analysis
- Function declarations and arrow functions
- Async/await patterns
- Try-catch error handling
- Variable declarations (var vs const/let)

### Security Checks
- SQL injection vulnerabilities
- Command injection risks
- Hardcoded secrets and API keys
- Unsafe eval() usage
- ReDoS (Regular Expression Denial of Service)

### Best Practices
- Console usage (suggest logging libraries)
- Synchronous file operations
- Promise error handling
- Callback patterns
- Express middleware patterns

### ESLint Integration
- Unused variables
- Console statements
- Eval usage
- Const/let preferences
- Modern JavaScript patterns

## Environment Variables

- `PORT`: Server port (default: 8002)
- `NODE_ENV`: Environment (development/production)

## Testing

The service includes comprehensive unit tests covering:
- Code analysis functionality
- Security vulnerability detection
- API endpoint behavior
- Error handling
- Edge cases

Run tests with coverage:
```bash
npm test
```

## Architecture

```
src/
├── app.ts              # Express application setup
├── index.ts            # Server entry point
├── models/
│   └── types.ts        # TypeScript interfaces
├── routes/
│   └── analyze.ts      # API routes
└── services/
    └── analyzer.ts     # Code analysis logic
```

## Integration

This service is designed to be called by the orchestrator Lambda function as part of the polyglot analysis pipeline. It provides JavaScript/Node.js ecosystem insights that complement the Python and Rust services.

## License

MIT
