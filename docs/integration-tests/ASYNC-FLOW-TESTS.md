# Async Flow Integration Tests

## Overview

This test suite validates the complete asynchronous analysis processing pipeline, ensuring that all components work together correctly:

1. **API Gateway** - Returns 202 Accepted immediately
2. **SNS Topic** - Receives and delivers messages
3. **Lambda (Orchestrator)** - Processes analysis asynchronously
4. **WebSocket** - Sends real-time updates
5. **Database** - Stores and updates analysis state

## Test Coverage

### 1. API Returns 202 Immediately
- ✅ Returns 202 Accepted status for valid requests
- ✅ Responds within 2 seconds (immediate response)
- ✅ Includes session ID and queued status
- ✅ Returns analysis ID
- ✅ Handles multiple concurrent requests

### 2. SNS Message Published
- ✅ Publishes message to SNS topic after accepting request
- ✅ Creates database record with queued status
- ✅ Handles SNS publish failures gracefully

### 3. Orchestrator Lambda Triggered
- ✅ Lambda is triggered via SNS subscription
- ✅ Status changes from 'queued' to 'processing'
- ✅ Completes within Lambda timeout (5 minutes)
- ✅ Updates database with results

### 4. WebSocket Updates Received
- ✅ Receives `analysis_queued` message immediately
- ✅ Receives `progress` updates during processing
- ✅ Receives `persona_response` messages
- ✅ Receives `synthesis` message
- ✅ Receives `complete` message
- ✅ Messages arrive in correct order

### 5. Database Updated Correctly
- ✅ Creates analysis record with queued status
- ✅ Sets `queued_at` timestamp
- ✅ Updates status from queued → processing → complete
- ✅ Stores persona responses as JSONB
- ✅ Stores synthesis as JSONB
- ✅ Sets `completed_at` timestamp

### 6. Error Scenarios
- ✅ Handles SNS publish failure
- ✅ Handles Lambda processing failure
- ✅ Updates database status to 'error' on failure
- ✅ Sends error messages via WebSocket
- ✅ Continues processing even if WebSocket disconnects
- ✅ No orphaned records on failure

### 7. End-to-End Flow
- ✅ Complete async flow from API request to completion
- ✅ All components working together
- ✅ Data consistency across all systems

## Running the Tests

### Prerequisites

1. **Infrastructure Deployed**
   ```bash
   cd infrastructure
   npm run deploy
   ```

2. **Environment Variables Set**
   ```bash
   cd backend/integration-tests
   cp .env.example .env
   # Edit .env with your deployed endpoints
   ```

3. **Database Initialized**
   ```bash
   cd infrastructure/scripts
   ./run-migrations.sh
   ```

### Run All Async Flow Tests

```bash
cd backend/integration-tests
npm test -- async-flow.test.ts
```

### Run Specific Test Suite

```bash
# Test API 202 responses
npm test -- async-flow.test.ts -t "API Returns 202 Immediately"

# Test SNS integration
npm test -- async-flow.test.ts -t "SNS Message Published"

# Test Lambda triggering
npm test -- async-flow.test.ts -t "Orchestrator Lambda Triggered"

# Test WebSocket updates
npm test -- async-flow.test.ts -t "WebSocket Updates Received"

# Test database updates
npm test -- async-flow.test.ts -t "Database Updated Correctly"

# Test error handling
npm test -- async-flow.test.ts -t "Error Scenarios"

# Test end-to-end flow
npm test -- async-flow.test.ts -t "End-to-End Async Flow"
```

### Run with Verbose Output

```bash
npm test -- async-flow.test.ts --verbose
```

## Test Timeouts

Different test suites have different timeout requirements:

- **API 202 Tests**: 10 seconds (fast)
- **SNS/Database Tests**: 15 seconds (medium)
- **Lambda Processing Tests**: 130 seconds (slow - waits for full analysis)
- **WebSocket Tests**: 65 seconds (medium - waits for messages)
- **End-to-End Tests**: 130 seconds (slow - full flow)

## Expected Test Duration

- **Fast tests** (API, SNS): ~30 seconds total
- **Medium tests** (WebSocket): ~5 minutes total
- **Slow tests** (Lambda, E2E): ~15 minutes total
- **All tests**: ~20-25 minutes

## Troubleshooting

### Tests Timing Out

If tests are timing out, check:

1. **Lambda Logs**
   ```bash
   aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow
   ```

2. **SNS Topic**
   ```bash
   aws sns list-topics
   aws sns get-topic-attributes --topic-arn <topic-arn>
   ```

3. **Database Connection**
   ```bash
   psql -h <db-host> -U <db-user> -d frankenstein_seance
   ```

4. **WebSocket Connection**
   ```bash
   wscat -c <websocket-url>?sessionId=test-123
   ```

### SNS Messages Not Delivered

Check:
- Lambda has SNS subscription
- Lambda has correct permissions
- Dead Letter Queue for failed messages

```bash
aws sns list-subscriptions-by-topic --topic-arn <topic-arn>
aws sqs get-queue-attributes --queue-url <dlq-url> --attribute-names All
```

### Database Not Updating

Check:
- Lambda has database credentials (Secrets Manager)
- VPC configuration allows Lambda to reach RDS
- Database schema is up to date

```bash
# Check Lambda environment variables
aws lambda get-function-configuration --function-name <function-name>

# Check database schema
psql -h <db-host> -U <db-user> -d frankenstein_seance -c "\d analyses"
```

### WebSocket Not Receiving Messages

Check:
- WebSocket API is deployed
- Lambda has permission to post to WebSocket
- Connection ID is valid

```bash
# Check WebSocket API
aws apigatewayv2 get-apis

# Check Lambda logs for WebSocket errors
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow --filter-pattern "WebSocket"
```

## Test Data Cleanup

Tests automatically clean up their data in `afterEach` hooks. If tests fail and leave orphaned data:

```sql
-- Clean up test sessions
DELETE FROM analyses WHERE session_id LIKE 'test-session-%';
DELETE FROM sessions WHERE session_id LIKE 'test-session-%';
```

## Monitoring Test Results

### CloudWatch Metrics

Monitor these metrics during test runs:

- **SNS**: `NumberOfMessagesPublished`, `NumberOfNotificationsFailed`
- **Lambda**: `Invocations`, `Errors`, `Duration`, `Throttles`
- **DLQ**: `ApproximateNumberOfMessagesVisible`

### CloudWatch Logs

Key log groups:
- `/aws/lambda/FrankensteinStack-AnalyzeHandler`
- `/aws/lambda/FrankensteinStack-Orchestrator`
- `/aws/apigateway/FrankensteinStack-Api`
- `/aws/websocket/FrankensteinStack-WebSocket`

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Async Flow Integration Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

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
      
      - name: Run async flow tests
        env:
          API_GATEWAY_URL: ${{ secrets.API_GATEWAY_URL }}
          WEBSOCKET_URL: ${{ secrets.WEBSOCKET_URL }}
          DB_HOST: ${{ secrets.DB_HOST }}
          DB_PASSWORD: ${{ secrets.DB_PASSWORD }}
        run: |
          cd backend/integration-tests
          npm test -- async-flow.test.ts
```

## Success Criteria

All tests should pass with:
- ✅ 0 failures
- ✅ 0 timeouts
- ✅ All assertions passing
- ✅ No orphaned database records
- ✅ No messages in DLQ

## Related Documentation

- [Async Analysis Design](../../../.kiro/specs/async-analysis/design.md)
- [Async Analysis Requirements](../../../.kiro/specs/async-analysis/requirements.md)
- [Integration Tests README](../README.md)
- [WebSocket Guide](../../WEBSOCKET-GUIDE.md)
