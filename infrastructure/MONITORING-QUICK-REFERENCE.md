# CloudWatch Monitoring - Quick Reference

## Quick Access

### View Dashboard
```bash
# Get dashboard URL
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' \
  --output text
```

### Subscribe to Alarms
```bash
# Get topic ARN
TOPIC_ARN=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AlarmTopicArn`].OutputValue' \
  --output text)

# Subscribe with email
aws sns subscribe \
  --topic-arn $TOPIC_ARN \
  --protocol email \
  --notification-endpoint your-email@example.com
```

## Common Commands

### View Alarms
```bash
# List all alarms
aws cloudwatch describe-alarms \
  --alarm-name-prefix "FrankensteinSeance-" \
  --query 'MetricAlarms[].{Name:AlarmName,State:StateValue,Reason:StateReason}' \
  --output table

# Check specific alarm
aws cloudwatch describe-alarms \
  --alarm-names "FrankensteinSeance-API-HighErrorRate"
```

### View Logs
```bash
# Tail Lambda logs
aws logs tail /aws/lambda/Orchestrator --follow

# Tail API Gateway logs
aws logs tail /aws/apigateway/frankenstein-seance --follow

# View specific time range
aws logs tail /aws/lambda/Orchestrator \
  --since 1h \
  --format short
```

### Query Logs with Insights
```bash
# Find errors in last hour
aws logs start-query \
  --log-group-name /aws/lambda/Orchestrator \
  --start-time $(date -u -d '1 hour ago' +%s) \
  --end-time $(date -u +%s) \
  --query-string 'fields @timestamp, @message | filter @message like /ERROR/ | sort @timestamp desc | limit 100'

# Find slow requests
aws logs start-query \
  --log-group-name /aws/lambda/Orchestrator \
  --start-time $(date -u -d '1 hour ago' +%s) \
  --end-time $(date -u +%s) \
  --query-string 'fields @timestamp, @duration | filter @duration > 3000 | sort @duration desc | limit 20'

# Get query results (use query-id from previous command)
aws logs get-query-results --query-id <query-id>
```

### View Metrics
```bash
# API Gateway request count
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApiGateway \
  --metric-name Count \
  --dimensions Name=ApiName,Value="Frankenstein Seance API" \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Sum

# Lambda errors
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Errors \
  --dimensions Name=FunctionName,Value=Orchestrator \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Sum

# RDS CPU utilization
aws cloudwatch get-metric-statistics \
  --namespace AWS/RDS \
  --metric-name CPUUtilization \
  --dimensions Name=DBInstanceIdentifier,Value=<instance-id> \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Average
```

## Alarm States

- **OK**: Metric is within threshold
- **ALARM**: Metric has breached threshold
- **INSUFFICIENT_DATA**: Not enough data to evaluate

## Key Metrics to Watch

### API Gateway
- **Count**: Total requests (should be steady or growing)
- **5XXError**: Server errors (should be near zero)
- **Latency**: Response time (should be < 5 seconds)

### Lambda Functions
- **Invocations**: Function calls (correlates with API requests)
- **Errors**: Failed invocations (should be < 1%)
- **Duration**: Execution time (watch for increases)
- **Throttles**: Concurrency limits hit (should be zero)

### ECS Services
- **CPUUtilization**: CPU usage (should be < 80%)
- **MemoryUtilization**: Memory usage (should be < 80%)

### RDS Database
- **DatabaseConnections**: Active connections (should be < 80)
- **CPUUtilization**: Database CPU (should be < 80%)
- **FreeableMemory**: Available memory (should be > 100MB)
- **ReadLatency/WriteLatency**: Query performance (should be < 100ms)

## Troubleshooting

### High API Latency
1. Check Lambda duration metrics
2. Check database query latency
3. Check ECS service CPU/memory
4. Review slow queries in Performance Insights

### Lambda Errors
1. Check CloudWatch Logs for error messages
2. Verify environment variables
3. Check IAM permissions
4. Review recent code changes

### Database Connection Issues
1. Check connection count metric
2. Verify security group rules
3. Check Lambda VPC configuration
4. Review connection pooling settings

### ECS Service Issues
1. Check CPU/memory utilization
2. Review container logs
3. Verify health check configuration
4. Check service desired vs running count

## Testing Monitoring

Run the test script:
```bash
./infrastructure/test-monitoring.sh
```

This will:
- Verify dashboard exists
- Check SNS topic and subscriptions
- List all alarms and their states
- Verify log groups exist
- Generate test traffic
- Check for recent metrics

## Cost Optimization

### Current Configuration
- Log retention: 7 days
- Metrics: Standard (5-minute intervals)
- Alarms: ~15 alarms
- Dashboard: 1 dashboard

### Estimated Monthly Cost
- Logs: ~$5-10 (depends on volume)
- Metrics: ~$3-5
- Alarms: ~$1-2
- Dashboard: Free (first 3 dashboards)
- **Total: ~$10-20/month**

### Reduce Costs
```bash
# Reduce log retention to 3 days
aws logs put-retention-policy \
  --log-group-name /aws/lambda/Orchestrator \
  --retention-in-days 3

# Delete unused log groups
aws logs delete-log-group \
  --log-group-name /aws/lambda/OldFunction

# Disable detailed monitoring (if enabled)
# This is done in the CDK stack configuration
```

## Additional Resources

- [CloudWatch Console](https://console.aws.amazon.com/cloudwatch/)
- [CloudWatch Pricing](https://aws.amazon.com/cloudwatch/pricing/)
- [CloudWatch Logs Insights](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/AnalyzingLogData.html)
- [RDS Performance Insights](https://console.aws.amazon.com/rds/home#performance-insights:)
- [ECS Container Insights](https://console.aws.amazon.com/cloudwatch/home#container-insights:)
