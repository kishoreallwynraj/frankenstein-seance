# Async Monitoring Quick Reference

## Quick Links

### Dashboard
```bash
# Get dashboard URL
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' \
  --output text
```

### Subscribe to Alarms
```bash
# Get alarm topic ARN
ALARM_TOPIC=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AlarmTopicArn`].OutputValue' \
  --output text)

# Subscribe your email
aws sns subscribe \
  --topic-arn $ALARM_TOPIC \
  --protocol email \
  --notification-endpoint your-email@example.com
```

## Key Metrics

### SNS Topic
```bash
# Messages published (last hour)
aws cloudwatch get-metric-statistics \
  --namespace AWS/SNS \
  --metric-name NumberOfMessagesPublished \
  --dimensions Name=TopicName,Value=frankenstein-analysis-queue \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Sum
```

### DLQ Depth
```bash
# Get DLQ URL
DLQ_URL=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AnalysisDLQUrl`].OutputValue' \
  --output text)

# Check current depth
aws sqs get-queue-attributes \
  --queue-url $DLQ_URL \
  --attribute-names ApproximateNumberOfMessages \
  --query 'Attributes.ApproximateNumberOfMessages'
```

### Orchestrator Duration
```bash
# Get max duration (last hour)
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=FrankensteinStack-Orchestrator \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Maximum
```

## Alarm States

### Check All Alarms
```bash
aws cloudwatch describe-alarms \
  --alarm-name-prefix FrankensteinSeance \
  --query 'MetricAlarms[*].[AlarmName,StateValue]' \
  --output table
```

### Check Specific Alarm
```bash
# DLQ alarm
aws cloudwatch describe-alarms \
  --alarm-names frankenstein-analysis-dlq-depth \
  --query 'MetricAlarms[0].StateValue'

# Duration alarm
aws cloudwatch describe-alarms \
  --alarm-names FrankensteinSeance-Orchestrator-LongDuration \
  --query 'MetricAlarms[0].StateValue'
```

## Troubleshooting Commands

### View DLQ Messages
```bash
# Receive messages (without deleting)
aws sqs receive-message \
  --queue-url $DLQ_URL \
  --max-number-of-messages 10 \
  --visibility-timeout 0
```

### View Lambda Logs
```bash
# Get recent orchestrator logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator \
  --follow \
  --format short
```

### View SNS Topic Subscriptions
```bash
SNS_TOPIC=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AnalysisTopicArn`].OutputValue' \
  --output text)

aws sns list-subscriptions-by-topic \
  --topic-arn $SNS_TOPIC \
  --query 'Subscriptions[*].[Protocol,Endpoint,SubscriptionArn]' \
  --output table
```

## Alarm Thresholds

| Alarm | Threshold | Evaluation | Action |
|-------|-----------|------------|--------|
| DLQ Depth | ≥ 1 message | 1 period | Investigate immediately |
| Orchestrator Duration | > 4 minutes | 1 period | Review performance |
| SNS Failures | ≥ 1 failure | 1 period | Check permissions |
| Orchestrator Errors | > 5 errors | 2 periods | Check logs |
| Orchestrator Throttles | ≥ 1 throttle | 1 period | Increase concurrency |

## Dashboard Sections

1. **Async Analysis Processing**
   - SNS message flow
   - DLQ metrics
   - Processing duration

2. **Lambda Functions**
   - Invocations, errors, duration, throttles

3. **API Gateway**
   - Requests, errors, latency

4. **Polyglot Services**
   - CPU and memory utilization

5. **RDS Database**
   - Connections, CPU, memory, latency

## Test Monitoring

```bash
# Run monitoring test script
./infrastructure/test-async-monitoring.sh
```

## Common Issues

### No Metrics Showing
- **Cause**: No traffic yet or metrics not published
- **Solution**: Wait 5-10 minutes after first request, or generate test traffic

### Alarm Not Triggering
- **Cause**: Threshold not met or insufficient data points
- **Solution**: Review alarm configuration and metric data

### No Alarm Notifications
- **Cause**: No email subscription or subscription not confirmed
- **Solution**: Subscribe email and confirm subscription

## Related Files

- [Detailed Monitoring Guide](./ASYNC-MONITORING.md)
- [CloudWatch Monitoring](./CLOUDWATCH-MONITORING.md)
- [Test Script](./test-async-monitoring.sh)
- [Design Document](../.kiro/specs/async-analysis/design.md)
