# Async Flow Testing - Complete Guide

## Table of Contents

1. [Overview](#overview)
2. [What Gets Tested](#what-gets-tested)
3. [Prerequisites](#prerequisites)
4. [Setup](#setup)
5. [Running Tests](#running-tests)
6. [Understanding Test Results](#understanding-test-results)
7. [Troubleshooting](#troubleshooting)
8. [Monitoring](#monitoring)
9. [CI/CD Integration](#cicd-integration)

## Overview

The async flow integration tests validate the complete asynchronous code analysis pipeline:

```
┌─────────┐      ┌─────────┐      ┌─────┐      ┌────────────┐
│ Client  │─────▶│   API   │─────▶│ SNS │─────▶│   Lambda   │
│         │◀─────│ (202)   │      │Topic│      │Orchestrator│
└─────────┘      └─────────┘      └─────┘      └──────┬─────┘
     │                                                  │
     │ WebSocket Updates                               │
     │◀────────────────────────────────────────────────┘
     │
     ▼
┌──────────┐
│ Database │
│ (queued) │
│(process) │
│(complete)│
└──────────┘
```

## What Gets Tested

### 1. Immediate API Response (202 Accepted)
- ✅ API returns 202 status within 2 seconds
- ✅ Response includes session ID and analysis ID
- ✅ Response indicates 'queued' status
- ✅ No blocking on long-running operations

### 2. SNS Message Publishing
- ✅ Message published to SNS topic
- ✅ Message contains all required analysis data
- ✅ Database record created with 'queued' status
- ✅ `queued_at` timestamp set
- ✅ Failure handling (no orphaned records)

### 3. Lambda Orchestrator Triggering
- ✅ Lambda invoked via SNS subscription
- ✅ Status transitions: queued → processing → complete
- ✅ Processing completes within 5-minute timeout
- ✅ All Bedrock calls succeed
- ✅ Persona generation works
- ✅ Synthesis generation works

### 4. WebSocket Real-Time Updates
- ✅ `analysis_queued` message sent immediately
- ✅ `progress` updates during processing
- ✅ `persona_response` messages for each persona
- ✅ `synthesis` message with final results
- ✅ `complete` message when done
- ✅ Messages arrive in correct order
- ✅ Processing continues if WebSocket disconnects

### 5. Database State Management
- ✅ Analysis record created with correct data
- ✅ Status field updated through lifecycle
- ✅ Timestamps recorded (queued_at, completed_at)
- ✅ Persona responses stored as JSONB
- ✅ Synthesis stored as JSONB
- ✅ Data integrity maintained

### 6. Error Handling
- ✅ SNS publish failures handled
- ✅ Lambda processing errors caught
- ✅ Database updated with error status
- ✅ Error messages sent via WebSocket
- ✅ No data corruption on failure
- ✅ Dead Letter Queue receives failed messages

### 7. End-to-End Flow
- ✅ Complete flow from request to completion
- ✅ All components working together
- ✅ Data consistency across systems
- ✅ Performance within acceptable limits

## Prerequisites

### Infrastructure Requirements

1. **AWS Infrastructure Deployed**
   - API Gateway (REST and WebSocket)
   - SNS Topic (`frankenstein-analysis-queue`)
   - Lambda Functions (AnalyzeHandler, Orchestrator)
   - RDS PostgreSQL Database
   - Dead Letter Queue (SQS)
   - CloudWatch Logs and Alarms

2. **Database Schema Updated**
   - `queued_at` column added to `analyses` table
   - Status constraint includes 'queued'
   - Migration 003 applied

3. **Lambda Configuration**
   - Orchestrator timeout: 300 seconds (5 minutes)
   - SNS trigger configured
   - Database credentials in Secrets Manager
   - WebSocket API permissions

4. **Environment Variables**
   - API Gateway URL
   - WebSocket URL
   - Database connection details
   - AWS region and credentials

### Local Requirements

- Node.js 20+
- npm or yarn
- AWS CLI configured
- PostgreSQL client (psql)
- Network access to AWS resources

## Setup

### Step 1: Verify Infrastructure

Run the verification script to check your setup:

```bash
cd backend/integration-tests
./verify-async-setup.sh
```

This checks:
- SNS topic exists
- Lambda functions deployed
- Database schema updated
- SNS triggers configured
- Permissions set correctly

### Step 2: Install Dependencies

```bash
cd backend/integration-tests
npm install
```

### Step 3: Configure Environment

#### Option A: Auto-Configure (Recommended)

```bash
./get-endpoints.sh
```

This automatically retrieves all endpoints from your AWS account.

#### Option B: Manual Configuration

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
# API Endpoints
API_GATEWAY_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod
WEBSOCKET_URL=wss://your-ws-id.execute-api.us-east-1.amazonaws.com/prod

# Database
DB_HOST=your-rds-endpoint.us-east-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=frankenstein_seance
DB_USER=admin
DB_PASSWORD=your-secure-password

# AWS
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
```

### Step 4: Test Connectivity

```bash
./test-connectivity.sh
```

Verifies you can reach all services.

### Step 5: Run Dry Run

```bash
./dry-run.sh
```

Quick smoke test before running full suite.

## Running Tests

### Run All Async Flow Tests

```bash
./run-tests.sh async
```

or

```bash
npm test -- async-flow.test.ts
```

### Run Specific Test Groups

#### Fast Tests (~30 seconds)

```bash
# API 202 responses
npm test -- async-flow.test.ts -t "API Returns 202 Immediately"

# SNS publishing
npm test -- async-flow.test.ts -t "SNS Message Published"
```

#### Medium Tests (~5 minutes)

```bash
# WebSocket updates
npm test -- async-flow.test.ts -t "WebSocket Updates Received"

# Database updates
npm test -- async-flow.test.ts -t "Database Updated Correctly"

# Error handling
npm test -- async-flow.test.ts -t "Error Scenarios"
```

#### Slow Tests (~15 minutes)

```bash
# Lambda processing
npm test -- async-flow.test.ts -t "Orchestrator Lambda Triggered"

# End-to-end flow
npm test -- async-flow.test.ts -t "End-to-End Async Flow"
```

### Run with Verbose Output

```bash
npm test -- async-flow.test.ts --verbose
```

### Run with Coverage

```bash
npm run test:coverage -- async-flow.test.ts
```

## Understanding Test Results

### Successful Test Output

```
PASS  tests/async-flow.test.ts (125.432 s)
  Async Analysis Flow Integration
    API Returns 202 Immediately
      ✓ should return 202 Accepted status (1234 ms)
      ✓ should return 202 with analysis ID (987 ms)
      ✓ should return 202 for multiple concurrent requests (2345 ms)
    SNS Message Published
      ✓ should publish message to SNS topic (3456 ms)
      ✓ should handle SNS publish failure gracefully (1234 ms)
    ...

Test Suites: 1 passed, 1 total
Tests:       30 passed, 30 total
Snapshots:   0 total
Time:        125.432 s
```

### Failed Test Output

```
FAIL  tests/async-flow.test.ts
  Async Analysis Flow Integration
    Orchestrator Lambda Triggered
      ✕ should trigger orchestrator Lambda via SNS (10234 ms)

  ● Async Analysis Flow Integration › Orchestrator Lambda Triggered › should trigger orchestrator Lambda via SNS

    Timeout waiting for analysis status 'processing' after 10000ms

      at waitForAnalysisStatus (tests/setup.ts:45:11)
```

### Common Test Failures

1. **Timeout Errors**
   - Cause: Lambda not triggered or taking too long
   - Check: Lambda logs, SNS subscriptions

2. **Connection Errors**
   - Cause: Network issues or wrong endpoints
   - Check: Environment variables, security groups

3. **Database Errors**
   - Cause: Schema not updated or connection issues
   - Check: Database migrations, credentials

4. **WebSocket Errors**
   - Cause: WebSocket API not deployed or permissions
   - Check: API Gateway, Lambda permissions

## Troubleshooting

### Tests Timing Out

**Symptom:** Tests fail with timeout errors

**Diagnosis:**
```bash
# Check Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow

# Check SNS subscriptions
aws sns list-subscriptions | grep Orchestrator

# Check Dead Letter Queue
aws sqs get-queue-attributes --queue-url <dlq-url> --attribute-names All
```

**Solutions:**
- Verify Lambda has SNS trigger
- Check Lambda timeout (should be 300s)
- Verify Lambda has database access
- Check CloudWatch logs for errors

### SNS Not Publishing

**Symptom:** Database never shows 'queued' status

**Diagnosis:**
```bash
# Check API Lambda permissions
aws lambda get-policy --function-name FrankensteinStack-AnalyzeHandler

# Check SNS topic
aws sns list-topics | grep analysis-queue

# Check CloudWatch metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/SNS \
  --metric-name NumberOfMessagesPublished \
  --dimensions Name=TopicName,Value=frankenstein-analysis-queue \
  --start-time $(date -u -d '10 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 60 \
  --statistics Sum
```

**Solutions:**
- Grant API Lambda permission to publish to SNS
- Verify SNS topic ARN in Lambda environment
- Check IAM role policies

### Lambda Not Triggered

**Symptom:** Status stays 'queued', never becomes 'processing'

**Diagnosis:**
```bash
# Check Lambda event source mappings
aws lambda list-event-source-mappings --function-name FrankensteinStack-Orchestrator

# Check SNS subscriptions
aws sns list-subscriptions-by-topic --topic-arn <topic-arn>

# Check Lambda invocations
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --dimensions Name=FunctionName,Value=FrankensteinStack-Orchestrator \
  --start-time $(date -u -d '10 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 60 \
  --statistics Sum
```

**Solutions:**
- Create SNS subscription for Lambda
- Verify Lambda has permission to be invoked by SNS
- Check Lambda is not throttled

### WebSocket Not Receiving

**Symptom:** No WebSocket messages received

**Diagnosis:**
```bash
# Check WebSocket API
aws apigatewayv2 get-apis

# Check Lambda WebSocket permissions
aws lambda get-policy --function-name FrankensteinStack-Orchestrator | grep execute-api

# Test WebSocket connection
wscat -c "<websocket-url>?sessionId=test-123"
```

**Solutions:**
- Deploy WebSocket API
- Grant Lambda permission to post to WebSocket
- Verify connection ID management

### Database Not Updating

**Symptom:** Database status not changing

**Diagnosis:**
```bash
# Check database schema
psql -h <db-host> -U <db-user> -d frankenstein_seance -c "\d analyses"

# Check Lambda database access
aws lambda get-function-configuration --function-name FrankensteinStack-Orchestrator | grep DB

# Check VPC configuration
aws lambda get-function-configuration --function-name FrankensteinStack-Orchestrator | grep VpcConfig
```

**Solutions:**
- Run database migrations
- Verify Lambda has database credentials
- Check VPC security groups allow Lambda to RDS
- Verify Secrets Manager access

## Monitoring

### During Test Execution

#### CloudWatch Metrics

```bash
# SNS metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/SNS \
  --metric-name NumberOfMessagesPublished \
  --dimensions Name=TopicName,Value=frankenstein-analysis-queue \
  --start-time $(date -u -d '30 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Sum

# Lambda metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --dimensions Name=FunctionName,Value=FrankensteinStack-Orchestrator \
  --start-time $(date -u -d '30 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Sum

# DLQ depth
aws sqs get-queue-attributes \
  --queue-url <dlq-url> \
  --attribute-names ApproximateNumberOfMessages
```

#### CloudWatch Logs

```bash
# Watch API Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-AnalyzeHandler --follow

# Watch Orchestrator Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow

# Filter for errors
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow --filter-pattern "ERROR"

# Filter for specific session
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow --filter-pattern "test-session-"
```

### After Test Completion

#### Check Dead Letter Queue

```bash
# Get DLQ messages
aws sqs receive-message --queue-url <dlq-url> --max-number-of-messages 10
```

If messages are in DLQ, investigate why they failed.

#### Check Database State

```sql
-- Check for orphaned records
SELECT * FROM analyses WHERE status = 'queued' AND queued_at < NOW() - INTERVAL '10 minutes';

-- Check test data cleanup
SELECT COUNT(*) FROM analyses WHERE session_id LIKE 'test-session-%';

-- Should be 0 if cleanup worked
```

## CI/CD Integration

### GitHub Actions

```yaml
name: Async Flow Integration Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 0 * * *'  # Daily

jobs:
  async-flow-tests:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: backend/integration-tests/package-lock.json
      
      - name: Install dependencies
        run: |
          cd backend/integration-tests
          npm ci
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Verify async setup
        run: |
          cd backend/integration-tests
          ./verify-async-setup.sh
      
      - name: Run async flow tests
        env:
          API_GATEWAY_URL: ${{ secrets.API_GATEWAY_URL }}
          WEBSOCKET_URL: ${{ secrets.WEBSOCKET_URL }}
          DB_HOST: ${{ secrets.DB_HOST }}
          DB_PASSWORD: ${{ secrets.DB_PASSWORD }}
        run: |
          cd backend/integration-tests
          npm test -- async-flow.test.ts --verbose
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: test-results
          path: backend/integration-tests/test-results/
      
      - name: Check Dead Letter Queue
        if: always()
        run: |
          DLQ_URL=$(aws sqs list-queues --queue-name-prefix frankenstein-dlq --query 'QueueUrls[0]' --output text)
          if [ -n "$DLQ_URL" ]; then
            MESSAGES=$(aws sqs get-queue-attributes --queue-url $DLQ_URL --attribute-names ApproximateNumberOfMessages --query 'Attributes.ApproximateNumberOfMessages' --output text)
            if [ "$MESSAGES" -gt 0 ]; then
              echo "::warning::Dead Letter Queue has $MESSAGES messages"
            fi
          fi
```

### GitLab CI

```yaml
async-flow-tests:
  stage: test
  image: node:20
  timeout: 30m
  
  before_script:
    - cd backend/integration-tests
    - npm ci
    - apt-get update && apt-get install -y awscli postgresql-client
  
  script:
    - ./verify-async-setup.sh
    - npm test -- async-flow.test.ts --verbose
  
  after_script:
    - |
      DLQ_URL=$(aws sqs list-queues --queue-name-prefix frankenstein-dlq --query 'QueueUrls[0]' --output text)
      if [ -n "$DLQ_URL" ]; then
        aws sqs get-queue-attributes --queue-url $DLQ_URL --attribute-names ApproximateNumberOfMessages
      fi
  
  artifacts:
    when: always
    paths:
      - backend/integration-tests/test-results/
    reports:
      junit: backend/integration-tests/test-results/junit.xml
  
  only:
    - main
    - develop
    - merge_requests
```

## Best Practices

1. **Run tests in isolated environment** - Use separate test AWS account or dedicated test stack

2. **Clean up test data** - Tests auto-cleanup, but verify no orphaned records

3. **Monitor during tests** - Watch CloudWatch logs and metrics

4. **Check Dead Letter Queue** - Investigate any messages in DLQ

5. **Document failures** - Record test failures with root cause and resolution

6. **Run regularly** - Schedule daily test runs to catch regressions

7. **Update tests** - Keep tests in sync with implementation changes

8. **Performance baseline** - Track test execution time to detect performance degradation

## Related Documentation

- [Async Flow Tests Details](tests/ASYNC-FLOW-TESTS.md)
- [Quick Start Guide](ASYNC-FLOW-QUICK-START.md)
- [Async Analysis Design](../../.kiro/specs/async-analysis/design.md)
- [Async Analysis Requirements](../../.kiro/specs/async-analysis/requirements.md)
- [Integration Tests README](README.md)
- [WebSocket Guide](../WEBSOCKET-GUIDE.md)

## Support

For issues or questions:

1. Check CloudWatch logs for errors
2. Review test output for specific failures
3. Run verification script: `./verify-async-setup.sh`
4. Check infrastructure deployment
5. Consult troubleshooting section above
6. Review related documentation

## Success Criteria

Tests are successful when:
- ✅ All tests pass (0 failures)
- ✅ No timeouts
- ✅ All assertions passing
- ✅ No orphaned database records
- ✅ No messages in Dead Letter Queue
- ✅ Execution time within expected range
- ✅ CloudWatch shows no errors
