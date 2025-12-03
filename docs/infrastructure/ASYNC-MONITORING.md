# Async Analysis Processing Monitoring

## Overview

This document describes the CloudWatch monitoring and alarms configured for the async analysis processing pipeline using SNS and Lambda.

## Architecture

```
API Handler → SNS Topic → Orchestrator Lambda
                ↓
           Dead Letter Queue (DLQ)
```

## Metrics Tracked

### SNS Topic Metrics

1. **NumberOfMessagesPublished**
   - Tracks messages published to the analysis queue
   - Period: 5 minutes
   - Statistic: Sum

2. **NumberOfNotificationsDelivered**
   - Tracks successful message deliveries to Lambda
   - Period: 5 minutes
   - Statistic: Sum

3. **NumberOfNotificationsFailed**
   - Tracks failed message deliveries
   - Period: 5 minutes
   - Statistic: Sum

### Dead Letter Queue (DLQ) Metrics

1. **ApproximateNumberOfMessagesVisible**
   - Current number of messages in DLQ
   - Period: 5 minutes
   - Statistic: Maximum

2. **ApproximateAgeOfOldestMessage**
   - Age of the oldest message in DLQ
   - Period: 5 minutes
   - Statistic: Maximum

### Lambda Orchestrator Metrics

1. **Duration**
   - Processing time for each analysis
   - Period: 5 minutes
   - Statistic: Average and Maximum

2. **Invocations**
   - Number of times orchestrator is invoked
   - Period: 5 minutes
   - Statistic: Sum

3. **Errors**
   - Number of failed executions
   - Period: 5 minutes
   - Statistic: Sum

4. **Throttles**
   - Number of throttled invocations
   - Period: 5 minutes
   - Statistic: Sum

## Alarms

### Critical Alarms

All critical alarms send notifications to the SNS topic: `frankenstein-seance-alarms`

#### 1. DLQ Depth Alarm
- **Name**: `frankenstein-analysis-dlq-depth`
- **Condition**: DLQ has ≥ 1 message
- **Evaluation**: 1 period
- **Action**: Immediate investigation required
- **What it means**: Analysis requests are failing and being sent to DLQ

#### 2. Orchestrator Long Duration Alarm
- **Name**: `FrankensteinSeance-Orchestrator-LongDuration`
- **Condition**: Processing duration > 4 minutes (240 seconds)
- **Evaluation**: 1 period
- **Action**: Review analysis complexity or Bedrock performance
- **What it means**: Analysis is taking too long and may timeout (5-minute Lambda limit)

#### 3. SNS Publish Failure Alarm
- **Name**: `FrankensteinSeance-SNS-PublishFailures`
- **Condition**: ≥ 1 failed message delivery
- **Evaluation**: 1 period
- **Action**: Check SNS topic and Lambda subscription
- **What it means**: Messages cannot be delivered to orchestrator Lambda

#### 4. Orchestrator Error Alarm
- **Name**: `FrankensteinSeance-Orchestrator-Errors`
- **Condition**: > 5 errors in 10 minutes
- **Evaluation**: 2 out of 2 periods
- **Action**: Check Lambda logs for error details
- **What it means**: Multiple analysis requests are failing

#### 5. Orchestrator Throttle Alarm
- **Name**: `FrankensteinSeance-Orchestrator-Throttles`
- **Condition**: ≥ 1 throttle event
- **Evaluation**: 1 period
- **Action**: Consider increasing reserved concurrency
- **What it means**: Too many concurrent requests, Lambda is throttling

## CloudWatch Dashboard

The monitoring dashboard is available at:
```
https://console.aws.amazon.com/cloudwatch/home?region=<region>#dashboards:name=FrankensteinSeance
```

### Dashboard Sections

#### 1. Async Analysis Processing
- SNS Messages Published vs Delivered (graph)
- SNS Message Failures (graph)
- DLQ Messages (graph)
- DLQ Oldest Message Age (graph)
- Current DLQ Depth (single value)
- Orchestrator Max Duration (single value)
- SNS Publish Failures (single value)

#### 2. Lambda Functions
- Invocations for all Lambda functions
- Errors for all Lambda functions
- Duration for all Lambda functions
- Throttles for all Lambda functions

#### 3. API Gateway
- Request count
- 4XX and 5XX errors
- Latency

#### 4. Polyglot Services (ECS)
- CPU utilization
- Memory utilization

#### 5. RDS Database
- Connections
- CPU utilization
- Memory
- Read/Write latency

## Troubleshooting Guide

### DLQ Has Messages

**Symptoms**: DLQ alarm triggered, messages in dead letter queue

**Investigation Steps**:
1. Check DLQ messages in AWS Console
2. Review orchestrator Lambda logs for errors
3. Check if Lambda has proper permissions
4. Verify database connectivity
5. Check Bedrock API availability

**Resolution**:
1. Fix the underlying issue
2. Manually reprocess DLQ messages if needed
3. Purge DLQ after resolution

### Long Processing Duration

**Symptoms**: Orchestrator duration alarm triggered

**Investigation Steps**:
1. Check CloudWatch Logs for slow operations
2. Review Bedrock API latency
3. Check polyglot service response times
4. Verify database query performance

**Resolution**:
1. Optimize Bedrock prompts
2. Increase Lambda memory (improves CPU)
3. Optimize database queries
4. Consider parallel processing improvements

### SNS Publish Failures

**Symptoms**: SNS failure alarm triggered

**Investigation Steps**:
1. Check API handler Lambda logs
2. Verify SNS topic exists and is accessible
3. Check IAM permissions for API handler
4. Review SNS topic subscription status

**Resolution**:
1. Fix IAM permissions
2. Verify SNS topic configuration
3. Check Lambda subscription to topic

### High Error Rate

**Symptoms**: Orchestrator error alarm triggered

**Investigation Steps**:
1. Check CloudWatch Logs for error patterns
2. Review recent code deployments
3. Check external service availability (Bedrock, polyglot services)
4. Verify database connectivity

**Resolution**:
1. Fix code issues if found
2. Rollback recent deployments if needed
3. Check service quotas and limits
4. Verify network connectivity

## Monitoring Best Practices

### Regular Checks

1. **Daily**: Review dashboard for anomalies
2. **Weekly**: Check DLQ for any accumulated messages
3. **Monthly**: Review alarm history and adjust thresholds if needed

### Alarm Threshold Tuning

Current thresholds are conservative. Adjust based on:
- Normal traffic patterns
- Acceptable error rates
- Business requirements
- Cost considerations

### Log Retention

- Lambda logs: 1 week
- API Gateway logs: 1 week
- Consider increasing for production environments

## Cost Considerations

### CloudWatch Costs

- **Metrics**: First 10 custom metrics free, then $0.30/metric/month
- **Alarms**: First 10 alarms free, then $0.10/alarm/month
- **Dashboard**: First 3 dashboards free, then $3/dashboard/month
- **Logs**: $0.50/GB ingested, $0.03/GB stored

### Current Setup

- ~20 custom metrics
- ~10 alarms
- 1 dashboard
- Estimated cost: ~$5-10/month

## Related Documentation

- [Design Document](../.kiro/specs/async-analysis/design.md)
- [Requirements](../.kiro/specs/async-analysis/requirements.md)
- [CloudWatch Monitoring Guide](./CLOUDWATCH-MONITORING.md)
- [SNS Lambda Integration](../SNS-LAMBDA-INTEGRATION-QUICK-REFERENCE.md)

## Outputs

The following CloudFormation outputs are available:

- `DashboardURL`: Direct link to CloudWatch dashboard
- `AlarmTopicArn`: SNS topic ARN for alarm notifications
- `AnalysisDLQUrl`: Dead letter queue URL
- `AnalysisDLQArn`: Dead letter queue ARN
- `AnalysisTopicArn`: SNS topic ARN for analysis queue
