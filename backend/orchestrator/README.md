# Analysis Orchestrator Lambda Function

Main Lambda function that orchestrates the entire AI code analysis pipeline for Frankenstein's Séance.

## Overview

This Lambda function coordinates:
1. **Initial AI Analysis** - Uses AWS Bedrock (Claude) to identify code issues
2. **Persona Generation** - Generates responses from legendary programmer personas
3. **Polyglot Services** - Calls Python, Node.js, and Rust analysis services in parallel
4. **Synthesis** - Combines all perspectives into unified recommendations
5. **Real-time Updates** - Streams results via WebSocket (API Gateway)
6. **Data Persistence** - Stores results in PostgreSQL

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway                               │
│              (REST + WebSocket)                             │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              Orchestrator Lambda                            │
│                                                             │
│  1. Initial Analysis (Bedrock)                             │
│  2. Persona Responses (Bedrock x3)                         │
│  3. Polyglot Services (Python, Node.js, Rust)             │
│  4. Synthesis (Bedrock)                                    │
│  5. Store Results (PostgreSQL)                             │
│  6. Stream Updates (WebSocket)                             │
└─────────────────────────────────────────────────────────────┘
```

## Features

### AI-Powered Analysis
- Uses Claude 3 Sonnet via AWS Bedrock
- Identifies bugs, security issues, performance problems, and code smells
- Structured JSON output with severity levels

### Legendary Programmer Personas
- Grace Hopper (1960s - COBOL)
- Dennis Ritchie (1970s - C)
- Bjarne Stroustrup (1980s - C++)
- Guido van Rossum (1990s-2000s - Python)
- Graydon Hoare (2010s - Rust)

Each persona provides character-consistent feedback based on their era and expertise.

### Polyglot Service Integration
- Calls Python, Node.js, and Rust analysis services in parallel
- Continues processing even if some services fail
- Aggregates insights from multiple language perspectives

### Real-time Streaming
- WebSocket support for live updates
- Streams persona responses as they complete
- Progress notifications throughout pipeline

### Error Handling
- Comprehensive error handling at each step
- Graceful degradation (continues if non-critical services fail)
- Detailed error logging to CloudWatch

## Environment Variables

```bash
# AWS Bedrock
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0

# Database (Secrets Manager)
DB_SECRET_ARN=arn:aws:secretsmanager:region:account-id:secret:frankenstein-db-secret

# Polyglot Services
PYTHON_SERVICE_URL=http://python-service:8001
NODEJS_SERVICE_URL=http://nodejs-service:8002
RUST_SERVICE_URL=http://rust-service:8003
```

### Database Credentials

Database credentials are **securely retrieved from AWS Secrets Manager** at runtime. The Lambda function:
- Fetches credentials using the `DB_SECRET_ARN` environment variable
- Caches credentials for the lifetime of the Lambda execution context
- Requires IAM permissions: `secretsmanager:GetSecretValue`

The secret should contain:
```json
{
  "host": "your-rds-endpoint.amazonaws.com",
  "port": 5432,
  "dbname": "frankenstein_seance",
  "username": "admin",
  "password": "your-secure-password"
}
```

## API Endpoints

### POST /analyze
Analyze code and return results.

**Request:**
```json
{
  "sessionId": "uuid",
  "filename": "example.py",
  "language": "python",
  "code": "print('hello world')"
}
```

**Response:**
```json
{
  "analysisId": "uuid",
  "status": "complete",
  "message": "Analysis complete"
}
```

### GET /analysis/{id}
Retrieve analysis by ID.

**Response:**
```json
{
  "analysisId": "uuid",
  "sessionId": "uuid",
  "filename": "example.py",
  "language": "python",
  "initialAnalysis": { ... },
  "personaResponses": [ ... ],
  "synthesis": { ... },
  "status": "complete",
  "processingTimeMs": 5000,
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### GET /history?sessionId={id}
Get user's analysis history.

**Response:**
```json
{
  "analyses": [
    { ... },
    { ... }
  ]
}
```

## Development

### Install Dependencies
```bash
npm install
```

### Build
```bash
npm run build
```

### Run Tests
```bash
npm test
```

### Run Tests with Coverage
```bash
npm test -- --coverage
```

### Lint
```bash
npm run lint
```

## Testing

The orchestrator includes comprehensive unit tests for:
- Bedrock client (AI interactions)
- Database service (PostgreSQL)
- WebSocket service (real-time updates)
- Polyglot client (service calls)
- Orchestrator logic (pipeline coordination)
- Lambda handlers (API endpoints)

Run tests:
```bash
npm test
```

## Deployment

This Lambda function is deployed via AWS CDK. See `infrastructure/` directory for deployment configuration.

```bash
cd ../../infrastructure
npm run build
cdk deploy
```

## Performance

- **Cold Start**: ~2-3 seconds
- **Warm Execution**: ~5-10 seconds for complete analysis
- **Memory**: 1024 MB
- **Timeout**: 5 minutes

## Error Handling

The orchestrator implements multiple layers of error handling:

1. **Service-level**: Each service call has timeout and retry logic
2. **Pipeline-level**: Continues processing if non-critical services fail
3. **Database-level**: Updates analysis status on errors
4. **WebSocket-level**: Notifies client of errors via WebSocket

## Monitoring

All logs are sent to CloudWatch Logs. Key metrics:
- Analysis duration
- Bedrock API calls
- Service failures
- Database operations

## Security

- **Database credentials stored in AWS Secrets Manager** (not environment variables)
- Credentials cached per Lambda execution context to minimize Secrets Manager calls
- All code content is encrypted at rest in PostgreSQL
- IAM roles follow least privilege principle
- API Gateway handles authentication
- Rate limiting prevents abuse
- Required IAM permissions:
  - `bedrock:InvokeModel` - For AI analysis
  - `secretsmanager:GetSecretValue` - For database credentials
  - `rds:DescribeDBInstances` - For RDS connectivity
  - `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents` - For CloudWatch logging

## Requirements Addressed

This implementation addresses the following requirements from the spec:
- **Requirement 2**: AI-Powered Code Analysis
- **Requirement 3**: Legendary Programmer Personas
- **Requirement 4**: Polyglot Service Architecture
- **Requirement 5**: AI Synthesis and Recommendations
- **Requirement 7**: Real-Time Updates
- **Requirement 8**: Code History and Sessions
- **Requirement 10**: Error Handling and Resilience

## License

MIT
