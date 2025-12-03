# Async Flow Tests - Quick Start Guide

## What These Tests Validate

The async flow integration tests validate the complete asynchronous analysis processing pipeline:

```
User Request → API (202) → SNS → Lambda → WebSocket Updates → Database
```

## Prerequisites

1. **Infrastructure deployed** with async analysis support
2. **Environment configured** (`.env` file with endpoints)
3. **Database initialized** with schema including `queued_at` column

## Quick Run

```bash
cd backend/integration-tests

# Run only async flow tests
./run-tests.sh async

# Or with npm
npm test -- async-flow.test.ts
```

## What Gets Tested

### ✅ API Returns 202 Immediately
- Response time < 2 seconds
- Status: `queued`
- Includes session ID and analysis ID

### ✅ SNS Message Published
- Message sent to SNS topic
- Database record created with `queued` status
- `queued_at` timestamp set

### ✅ Lambda Triggered
- Orchestrator Lambda invoked via SNS
- Status changes: `queued` → `processing` → `complete`
- Completes within 5 minutes

### ✅ WebSocket Updates
- `analysis_queued` message
- `progress` updates
- `persona_response` messages
- `synthesis` message
- `complete` message

### ✅ Database Updated
- Analysis record created
- Status transitions tracked
- Persona responses stored (JSONB)
- Synthesis stored (JSONB)
- Timestamps recorded

### ✅ Error Handling
- SNS publish failures
- Lambda processing errors
- WebSocket disconnections
- No orphaned data

## Expected Duration

- **Fast tests** (API, SNS): ~30 seconds
- **Medium tests** (WebSocket): ~5 minutes
- **Slow tests** (Lambda, E2E): ~15 minutes
- **All async tests**: ~20-25 minutes

## Common Issues

### Tests Timeout

**Symptom:** Tests fail with timeout errors

**Check:**
```bash
# Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow

# SNS topic
aws sns list-subscriptions-by-topic --topic-arn <topic-arn>

# Dead Letter Queue
aws sqs get-queue-attributes --queue-url <dlq-url>
```

### SNS Not Publishing

**Symptom:** Database never shows `queued` status

**Check:**
```bash
# API Lambda permissions
aws lambda get-policy --function-name FrankensteinStack-AnalyzeHandler

# SNS topic exists
aws sns list-topics | grep frankenstein
```

### Lambda Not Triggered

**Symptom:** Status stays `queued`, never becomes `processing`

**Check:**
```bash
# SNS subscription
aws sns list-subscriptions | grep Orchestrator

# Lambda configuration
aws lambda get-function-configuration --function-name FrankensteinStack-Orchestrator
```

### WebSocket Not Receiving

**Symptom:** No WebSocket messages received

**Check:**
```bash
# WebSocket API
aws apigatewayv2 get-apis

# Lambda WebSocket permissions
aws lambda get-policy --function-name FrankensteinStack-Orchestrator | grep execute-api
```

## Verify Infrastructure

Before running tests, verify your infrastructure supports async flow:

```bash
# Check SNS topic exists
aws sns list-topics | grep analysis-queue

# Check Lambda has SNS trigger
aws lambda list-event-source-mappings --function-name FrankensteinStack-Orchestrator

# Check database schema
psql -h <db-host> -U <db-user> -d frankenstein_seance -c "\d analyses"
# Should show 'queued_at' column
```

## Run Specific Test Groups

```bash
# Only API 202 tests (fast)
npm test -- async-flow.test.ts -t "API Returns 202 Immediately"

# Only SNS tests (fast)
npm test -- async-flow.test.ts -t "SNS Message Published"

# Only Lambda tests (slow)
npm test -- async-flow.test.ts -t "Orchestrator Lambda Triggered"

# Only WebSocket tests (medium)
npm test -- async-flow.test.ts -t "WebSocket Updates Received"

# Only database tests (medium)
npm test -- async-flow.test.ts -t "Database Updated Correctly"

# Only error tests (medium)
npm test -- async-flow.test.ts -t "Error Scenarios"

# End-to-end test (slow)
npm test -- async-flow.test.ts -t "End-to-End Async Flow"
```

## Success Criteria

All tests pass with:
- ✅ 0 failures
- ✅ 0 timeouts
- ✅ All assertions passing
- ✅ No orphaned database records
- ✅ No messages in Dead Letter Queue

## Monitoring During Tests

### CloudWatch Metrics to Watch

```bash
# SNS metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/SNS \
  --metric-name NumberOfMessagesPublished \
  --dimensions Name=TopicName,Value=frankenstein-analysis-queue \
  --start-time $(date -u -d '10 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 60 \
  --statistics Sum

# Lambda metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --dimensions Name=FunctionName,Value=FrankensteinStack-Orchestrator \
  --start-time $(date -u -d '10 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 60 \
  --statistics Sum
```

### CloudWatch Logs

```bash
# Watch API Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-AnalyzeHandler --follow

# Watch Orchestrator Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow

# Filter for errors
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow --filter-pattern "ERROR"
```

## Clean Up After Tests

Tests automatically clean up, but if needed:

```sql
-- Remove test data
DELETE FROM analyses WHERE session_id LIKE 'test-session-%';
DELETE FROM sessions WHERE session_id LIKE 'test-session-%';
```

## Next Steps

After tests pass:
1. ✅ Async flow is working correctly
2. ✅ Ready for production deployment
3. ✅ Monitor CloudWatch metrics in production
4. ✅ Set up alarms for DLQ depth and Lambda errors

## Related Documentation

- [Async Flow Tests Details](tests/ASYNC-FLOW-TESTS.md)
- [Async Analysis Design](../../.kiro/specs/async-analysis/design.md)
- [Async Analysis Requirements](../../.kiro/specs/async-analysis/requirements.md)
- [Integration Tests README](README.md)
