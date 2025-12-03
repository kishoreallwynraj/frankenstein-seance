# Backend Integration Tests

Comprehensive integration tests for Frankenstein's Séance backend APIs, database operations, polyglot services, and AWS Bedrock integration.

## Overview

This test suite validates the complete backend system including:

- **API Endpoints**: /analyze, /samples, /upload, /history
- **WebSocket**: Real-time analysis updates
- **Database**: PostgreSQL operations (sessions, analyses, sample codes)
- **Polyglot Services**: Python, Node.js, and Rust analysis services
- **AWS Bedrock**: AI persona generation and synthesis

## Prerequisites

### Required Services

1. **API Gateway**: Deployed REST and WebSocket APIs
2. **PostgreSQL Database**: RDS instance with schema initialized
3. **Polyglot Services**: Python, Node.js, and Rust services running
4. **AWS Bedrock**: Access to Claude model in your AWS account

### Required Tools

- Node.js 20+
- npm or yarn
- AWS credentials configured (for Bedrock tests)

## Setup

### Quick Setup (Recommended)

```bash
cd backend/integration-tests

# 1. Install dependencies
npm install

# 2. Auto-retrieve endpoints from AWS
./get-endpoints.sh

# 3. Test connectivity
./test-connectivity.sh

# 4. Run dry-run validation
./dry-run.sh

# 5. Run tests
./run-tests.sh
```

### Manual Setup

If you prefer manual configuration or automatic setup doesn't work:

#### 1. Install Dependencies

```bash
cd backend/integration-tests
npm install
```

#### 2. Configure Environment

Copy the example environment file and update with your values:

```bash
cp .env.example .env
```

Edit `.env` with your actual endpoints and credentials:

```env
API_GATEWAY_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod
WEBSOCKET_URL=wss://your-websocket-id.execute-api.us-east-1.amazonaws.com/prod
DB_HOST=your-rds-endpoint.us-east-1.rds.amazonaws.com
DB_PASSWORD=your-secure-password
# ... etc
```

#### 3. Verify Services

Ensure all services are running and accessible:

```bash
# Automated connectivity test
./test-connectivity.sh

# Or manual checks:
curl $API_GATEWAY_URL/samples
curl http://your-alb:8001/health  # Python
curl http://your-alb:8002/health  # Node.js
curl http://your-alb:8003/health  # Rust
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT 1"
```

## Helper Scripts

### Get Endpoints (`get-endpoints.sh`)

Automatically retrieves all deployed endpoint URLs from your AWS account:

```bash
# Use default stack name (FrankensteinStack) and region (us-east-1)
./get-endpoints.sh

# Specify custom stack name and region
./get-endpoints.sh MyStackName us-west-2
```

**What it does:**
- Queries CloudFormation stack outputs
- Finds API Gateway endpoints (REST and WebSocket)
- Retrieves RDS database connection info from Secrets Manager
- Locates Application Load Balancer for polyglot services
- Checks Bedrock access
- Generates `.env` file automatically

### Test Connectivity (`test-connectivity.sh`)

Tests connectivity to all backend services:

```bash
./test-connectivity.sh
```

**What it tests:**
- API Gateway REST endpoints
- WebSocket endpoint
- PostgreSQL database connection
- Python, Node.js, and Rust services
- AWS Bedrock access

**Output:**
- ✓ Service accessible
- ✗ Service not accessible
- Summary with success rate
- Troubleshooting tips for failures

### Dry Run (`dry-run.sh`)

Quick validation before running full test suite:

```bash
./dry-run.sh
```

**What it does:**
- Validates configuration
- Tests basic API endpoints
- Queries database
- Checks polyglot services
- Submits sample analysis
- Provides recommendations

**Use cases:**
- Before running full tests
- After configuration changes
- Quick smoke test
- CI/CD pre-flight checks

## Running Tests

### Run All Tests

```bash
./run-tests.sh
```

or

```bash
npm test
```

### Run Specific Test Suites

```bash
# Analyze endpoint tests
./run-tests.sh analyze

# Samples endpoint tests
./run-tests.sh samples

# Upload endpoint tests
./run-tests.sh upload

# History endpoint tests
./run-tests.sh history

# WebSocket tests
./run-tests.sh websocket

# Database tests
./run-tests.sh database

# Polyglot services tests
./run-tests.sh polyglot

# Bedrock integration tests
./run-tests.sh bedrock
```

### Run with Coverage

```bash
./run-tests.sh coverage
```

or

```bash
npm run test:coverage
```

Coverage reports will be generated in the `coverage/` directory.

### Verbose Output

```bash
npm run test:verbose
```

## Test Suites

### 1. Analyze Endpoint Tests (`analyze-endpoint.test.ts`)

Tests the main `/analyze` endpoint that orchestrates code analysis.

**Test Cases:**
- Valid code analysis (Python, JavaScript)
- Invalid code handling
- Empty code rejection
- Large file rejection
- Missing required fields
- Unsupported languages
- Sample code analysis (memory leak, SQL injection)
- Rate limiting
- Concurrent requests

**Requirements Covered:** 1.1, 1.2, 2.1, 2.2

### 2. Samples Endpoint Tests (`samples-endpoint.test.ts`)

Tests the `/samples` endpoint for retrieving sample code.

**Test Cases:**
- List all samples
- Required fields validation
- Valid issue types
- Valid languages
- Filter by language
- Filter by issue type
- Combined filters
- Non-empty code content
- Expected issues
- Performance (< 1 second)

**Requirements Covered:** 1.5

### 3. Upload Endpoint Tests (`upload-endpoint.test.ts`)

Tests file upload functionality.

**Test Cases:**
- Valid file upload (Python, JavaScript, etc.)
- Language auto-detection
- File metadata
- Files over 10MB rejection
- Unsupported file types
- Empty files
- Files without extension
- Missing required fields
- UTF-8 encoding
- S3 integration
- Unique file IDs
- Filename sanitization
- Malicious code patterns

**Requirements Covered:** 1.1

### 4. History Endpoint Tests (`history-endpoint.test.ts`)

Tests analysis history retrieval.

**Test Cases:**
- Empty history for new session
- Analyses after submission
- Required fields
- Reverse chronological order
- Pagination (limit, offset)
- Default limit (10)
- Filter by language
- Filter by date range
- Get specific analysis by ID
- 404 for non-existent analysis
- Session isolation
- Clear history
- Missing session ID rejection
- Analysis status

**Requirements Covered:** 8.1

### 5. WebSocket Tests (`websocket.test.ts`)

Tests real-time WebSocket updates during analysis.

**Test Cases:**
- Establish connection
- Connection with session ID
- Connection acknowledgment
- Graceful disconnect
- Multiple concurrent connections
- Progress updates
- Persona responses
- Synthesis result
- Message order
- Error messages
- Reconnection
- Valid JSON format
- Timestamp in messages
- Session isolation

**Requirements Covered:** 7.1

### 6. Database Tests (`database.test.ts`)

Tests PostgreSQL database operations.

**Test Cases:**
- Create session
- Retrieve session
- Update last_accessed
- Delete session
- Store analysis
- Retrieve analysis by ID
- Retrieve analyses by session
- Update analysis status
- Store persona responses (JSONB)
- Store synthesis (JSONB)
- Delete analysis
- Cascade delete
- Sample codes retrieval
- Filter sample codes
- Index usage
- Data cleanup (30+ days)
- Transactions and rollback

**Requirements Covered:** 8.1

### 7. Polyglot Services Tests (`polyglot-services.test.ts`)

Tests Python, Node.js, and Rust analysis services.

**Test Cases:**

**Python Service:**
- Health check
- Analyze Python code
- Detect Python-specific issues
- Handle invalid syntax
- Provide code examples
- Concurrent requests

**Node.js Service:**
- Health check
- Analyze JavaScript code
- Detect JavaScript-specific issues
- Analyze async/await patterns
- Detect callback hell
- Handle TypeScript code

**Rust Service:**
- Health check
- Analyze from Rust perspective
- Memory safety insights
- Ownership pattern suggestions
- Analyze Rust code directly

**Service Coordination:**
- Parallel execution
- Partial failure handling
- Diverse perspectives

**Error Handling:**
- Missing required fields
- Invalid JSON
- Service timeout

**Requirements Covered:** 4.1, 4.2

### 8. Bedrock Integration Tests (`bedrock.test.ts`)

Tests AWS Bedrock AI integration.

**Test Cases:**
- Model invocation
- Temperature settings
- Max tokens limit
- Code analysis
- Security vulnerability detection
- Grace Hopper persona
- Dennis Ritchie persona
- Multiple persona responses
- Synthesis
- Recommendation prioritization
- Invalid model ID
- Malformed request
- Rate limiting
- Response parsing
- Code example extraction

**Requirements Covered:** 2.1, 2.2, 3.1

### 9. Async Flow Integration Tests (`async-flow.test.ts`)

Tests the complete asynchronous analysis processing pipeline with SNS, Lambda, WebSocket, and Database integration.

**Test Cases:**

**API Returns 202 Immediately:**
- Returns 202 Accepted status
- Responds within 2 seconds
- Includes session ID and queued status
- Returns analysis ID
- Handles concurrent requests

**SNS Message Published:**
- Publishes message to SNS topic
- Creates database record with queued status
- Handles SNS publish failures

**Orchestrator Lambda Triggered:**
- Lambda triggered via SNS
- Status changes from queued to processing
- Completes within Lambda timeout (5 minutes)
- Updates database with results

**WebSocket Updates Received:**
- Receives analysis_queued message
- Receives progress updates
- Receives persona_response messages
- Receives synthesis message
- Receives complete message
- Messages in correct order

**Database Updated Correctly:**
- Creates analysis with queued status
- Sets queued_at timestamp
- Updates status: queued → processing → complete
- Stores persona responses (JSONB)
- Stores synthesis (JSONB)
- Sets completed_at timestamp

**Error Scenarios:**
- Handles SNS publish failure
- Handles Lambda processing failure
- Updates status to error on failure
- Sends error messages via WebSocket
- Continues processing without WebSocket
- No orphaned records on failure

**End-to-End Flow:**
- Complete async flow validation
- All components working together
- Data consistency across systems

**Requirements Covered:** All async analysis requirements (1.1, 1.2, 1.3, 2.1-2.5, 3.1-3.4, 4.1-4.4, 5.1-5.4)

**Documentation:** See [ASYNC-FLOW-TESTS.md](tests/ASYNC-FLOW-TESTS.md) for detailed information.

## Test Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `API_GATEWAY_URL` | REST API endpoint | `http://localhost:3000` |
| `WEBSOCKET_URL` | WebSocket endpoint | `ws://localhost:3001` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Database name | `frankenstein_seance_test` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | `postgres` |
| `PYTHON_SERVICE_URL` | Python service URL | `http://localhost:8001` |
| `NODEJS_SERVICE_URL` | Node.js service URL | `http://localhost:8002` |
| `RUST_SERVICE_URL` | Rust service URL | `http://localhost:8003` |
| `AWS_REGION` | AWS region | `us-east-1` |
| `BEDROCK_MODEL_ID` | Bedrock model ID | `anthropic.claude-3-sonnet-20240229-v1:0` |

### Timeouts

- Default test timeout: 30 seconds
- WebSocket tests: 35 seconds (allows for analysis completion)
- Bedrock tests: 20 seconds per request

## Troubleshooting

### Tests Failing to Connect

**Problem:** Tests fail with connection errors.

**Solution:**
1. Verify all services are running
2. Check firewall rules and security groups
3. Ensure VPN/network access if services are in private subnet
4. Verify environment variables are correct

### Database Tests Failing

**Problem:** Database tests fail with authentication errors.

**Solution:**
1. Verify database credentials in `.env`
2. Check database security group allows connections
3. Ensure database schema is initialized
4. Verify database user has necessary permissions

### Bedrock Tests Failing

**Problem:** Bedrock tests fail with permission errors.

**Solution:**
1. Verify AWS credentials are configured
2. Check IAM permissions for Bedrock access
3. Ensure Bedrock model is available in your region
4. Verify model ID is correct

### WebSocket Tests Timing Out

**Problem:** WebSocket tests timeout waiting for messages.

**Solution:**
1. Verify WebSocket API is deployed
2. Check Lambda functions are running
3. Increase test timeout if analysis takes longer
4. Check CloudWatch logs for errors

### Rate Limiting

**Problem:** Tests fail due to rate limiting.

**Solution:**
1. Run tests sequentially instead of in parallel
2. Increase delays between requests
3. Use separate test sessions
4. Check API Gateway throttling settings

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Integration Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: |
          cd backend/integration-tests
          npm install
      
      - name: Run tests
        env:
          API_GATEWAY_URL: ${{ secrets.API_GATEWAY_URL }}
          WEBSOCKET_URL: ${{ secrets.WEBSOCKET_URL }}
          DB_HOST: ${{ secrets.DB_HOST }}
          DB_PASSWORD: ${{ secrets.DB_PASSWORD }}
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        run: |
          cd backend/integration-tests
          ./run-tests.sh
      
      - name: Upload coverage
        uses: codecov/codecov-action@v2
        with:
          directory: backend/integration-tests/coverage
```

## Test Results Documentation

After running tests, document results in `TEST-RESULTS.md`:

```markdown
# Integration Test Results

**Date:** 2024-01-15
**Environment:** Production
**Tester:** [Your Name]

## Summary

- Total Tests: 150
- Passed: 148
- Failed: 2
- Skipped: 0
- Duration: 5m 32s

## Failed Tests

1. **websocket.test.ts - should receive synthesis result**
   - Error: Timeout waiting for synthesis
   - Root Cause: Lambda function timeout
   - Fix: Increased Lambda timeout to 5 minutes

2. **bedrock.test.ts - should handle rate limiting**
   - Error: Too many requests
   - Root Cause: Bedrock rate limit exceeded
   - Fix: Added exponential backoff

## Coverage

- Statements: 87%
- Branches: 82%
- Functions: 89%
- Lines: 86%

## Recommendations

1. Increase Lambda timeout for complex analyses
2. Implement request queuing for Bedrock calls
3. Add more error handling tests
```

## Best Practices

1. **Run tests before deployment** to catch issues early
2. **Use separate test environment** to avoid affecting production data
3. **Clean up test data** after each test run
4. **Monitor test execution time** and optimize slow tests
5. **Keep tests independent** - each test should work in isolation
6. **Use meaningful test names** that describe what is being tested
7. **Document test failures** with root cause and resolution
8. **Update tests** when requirements or APIs change

## Contributing

When adding new tests:

1. Follow existing test structure and naming conventions
2. Add tests to appropriate test suite file
3. Update this README with new test cases
4. Ensure tests are independent and can run in any order
5. Add proper error handling and cleanup
6. Document any new environment variables needed

## Support

For issues or questions:

1. Check CloudWatch logs for backend errors
2. Review test output for specific error messages
3. Verify all services are running and accessible
4. Check environment configuration
5. Consult the main project README for deployment issues
