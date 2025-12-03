# CloudWatch Monitoring Setup

## Overview

Comprehensive CloudWatch monitoring has been configured for all services in the Frankenstein's Séance application. This includes metrics, alarms, and a centralized dashboard for observability.

## Dashboard

A CloudWatch Dashboard named **FrankensteinSeance** provides a single-pane-of-glass view of all system metrics.

### Access the Dashboard

After deployment, the dashboard URL will be available in the stack outputs:

```bash
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' \
  --output text
```

Or access directly:
```
https://console.aws.amazon.com/cloudwatch/home?region=us-east-1#dashboards:name=FrankensteinSeance
```

## Metrics Collected

### API Gateway Metrics

- **Request Count**: Total number of API requests
- **4XX Errors**: Client errors (validation, authentication)
- **5XX Errors**: Server errors (Lambda failures, timeouts)
- **Latency**: Average response time in milliseconds

### Lambda Function Metrics

For each Lambda function (Upload Handler, Orchestrator, History Handler, Samples Handler):

- **Invocations**: Number of function invocations
- **Errors**: Number of failed invocations
- **Duration**: Average execution time
- **Throttles**: Number of throttled invocations due to concurrency limits

### ECS Service Metrics

For each polyglot service (Python, Node.js, Rust):

- **CPU Utilization**: Percentage of allocated CPU used
- **Memory Utilization**: Percentage of allocated memory used

### RDS Database Metrics

- **Database Connections**: Number of active connections
- **CPU Utilization**: Database instance CPU usage
- **Freeable Memory**: Available memory on the database instance
- **Read Latency**: Average time for read operations
- **Write Latency**: Average time for write operations

## Alarms

Critical alarms are configured to detect issues before they impact users. All alarms are integrated with SNS using CloudWatch Actions to send notifications to the alarm topic.

### API Gateway Alarms

1. **High Error Rate**
   - Triggers when 5XX errors exceed 10 requests in 10 minutes
   - Evaluation: 2 out of 2 data points
   - Action: SNS notification via CloudWatch Actions

2. **High Latency**
   - Triggers when average latency exceeds 5 seconds
   - Evaluation: 2 out of 3 data points
   - Action: SNS notification via CloudWatch Actions

### Lambda Function Alarms

For each Lambda function:

1. **Error Alarm**
   - Triggers when errors exceed 5 in 10 minutes
   - Evaluation: 2 out of 2 data points
   - Action: SNS notification via CloudWatch Actions

2. **Throttle Alarm**
   - Triggers when any throttling occurs
   - Evaluation: 1 out of 1 data point
   - Action: SNS notification via CloudWatch Actions

### ECS Service Alarms

For each polyglot service:

1. **High CPU**
   - Triggers when CPU utilization exceeds 80%
   - Evaluation: 2 out of 3 data points
   - Action: SNS notification via CloudWatch Actions

2. **High Memory**
   - Triggers when memory utilization exceeds 80%
   - Evaluation: 2 out of 3 data points
   - Action: SNS notification via CloudWatch Actions

### RDS Database Alarms

1. **High CPU**
   - Triggers when CPU utilization exceeds 80%
   - Evaluation: 2 out of 3 data points
   - Action: SNS notification via CloudWatch Actions

2. **Low Memory**
   - Triggers when freeable memory drops below 100MB
   - Evaluation: 2 out of 3 data points
   - Action: SNS notification via CloudWatch Actions

3. **High Connections**
   - Triggers when connections exceed 80
   - Evaluation: 2 out of 2 data points
   - Action: SNS notification via CloudWatch Actions

## SNS Topic for Alarms

All critical alarms send notifications to the SNS topic: `frankenstein-seance-alarms`

### Subscribe to Alarms

To receive email notifications:

```bash
# Get the topic ARN
TOPIC_ARN=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AlarmTopicArn`].OutputValue' \
  --output text)

# Subscribe with your email
aws sns subscribe \
  --topic-arn $TOPIC_ARN \
  --protocol email \
  --notification-endpoint your-email@example.com
```

You'll receive a confirmation email. Click the link to confirm the subscription.

### Other Notification Options

You can also subscribe using:
- **SMS**: `--protocol sms --notification-endpoint +1234567890`
- **Lambda**: `--protocol lambda --notification-endpoint arn:aws:lambda:...`
- **SQS**: `--protocol sqs --notification-endpoint arn:aws:sqs:...`
- **HTTPS**: `--protocol https --notification-endpoint https://your-webhook.com`

## Log Aggregation

All services send logs to CloudWatch Logs with organized log groups:

### Log Groups

- `/aws/apigateway/frankenstein-seance` - API Gateway access logs
- `/aws/apigateway/frankenstein-seance-websocket` - WebSocket API logs
- `/aws/lambda/UploadHandler` - Upload handler logs
- `/aws/lambda/Orchestrator` - Orchestrator logs
- `/aws/lambda/HistoryHandler` - History handler logs
- `/aws/lambda/SamplesHandler` - Samples handler logs
- `/aws/ecs/python-service` - Python service logs
- `/aws/ecs/nodejs-service` - Node.js service logs
- `/aws/ecs/rust-service` - Rust service logs
- `/aws/rds/instance/frankenstein-seance/postgresql` - PostgreSQL logs

### Log Retention

All logs are retained for **7 days** to balance observability with cost.

### Querying Logs

Use CloudWatch Logs Insights to query logs:

```sql
-- Find all errors in the last hour
fields @timestamp, @message
| filter @message like /ERROR/
| sort @timestamp desc
| limit 100

-- Find slow Lambda executions
fields @timestamp, @duration
| filter @duration > 3000
| sort @duration desc
| limit 20

-- Find API Gateway 5XX errors
fields @timestamp, status, requestId
| filter status >= 500
| sort @timestamp desc
```

## Performance Insights

RDS Performance Insights is enabled for the PostgreSQL database with default retention (7 days).

### Access Performance Insights

1. Go to RDS Console
2. Select the `frankenstein-seance` database
3. Click on "Performance Insights" tab

Performance Insights provides:
- Top SQL queries by execution time
- Database load metrics
- Wait events analysis
- Query execution plans

## Container Insights

ECS Container Insights is enabled for the polyglot services cluster.

### Access Container Insights

1. Go to CloudWatch Console
2. Navigate to "Container Insights"
3. Select the `frankenstein-polyglot-services` cluster

Container Insights provides:
- Container-level CPU and memory metrics
- Network metrics
- Task-level performance data
- Service map visualization

## Monitoring Best Practices

### Regular Checks

1. **Daily**: Review dashboard for anomalies
2. **Weekly**: Check alarm history and adjust thresholds if needed
3. **Monthly**: Review log retention and storage costs

### Alarm Tuning

If you receive too many false positives:

1. Increase evaluation periods
2. Increase threshold values
3. Adjust data points to alarm ratio

If you miss real issues:

1. Decrease threshold values
2. Add more specific alarms
3. Reduce evaluation periods

### Cost Optimization

To reduce CloudWatch costs:

1. Reduce log retention period
2. Use metric filters instead of storing all logs
3. Archive old logs to S3
4. Disable detailed monitoring if not needed

## Troubleshooting

### No Data in Dashboard

If metrics aren't showing:

1. Verify services are running
2. Check that CloudWatch agent is installed (for custom metrics)
3. Wait 5-10 minutes for metrics to propagate
4. Verify IAM permissions for CloudWatch

### Alarms Not Triggering

If alarms aren't firing when they should:

1. Check alarm state in CloudWatch console
2. Verify SNS topic subscription is confirmed
3. Check alarm threshold and evaluation settings
4. Review metric data to ensure it's being collected

### High CloudWatch Costs

If costs are higher than expected:

1. Review log ingestion volume
2. Check for unnecessary custom metrics
3. Reduce log retention period
4. Use metric filters to reduce log storage
5. Consider sampling for high-volume logs

## Testing the Monitoring

### Generate Test Traffic

```bash
# Get API URL
API_URL=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' \
  --output text)

# Generate requests
for i in {1..100}; do
  curl -X GET "${API_URL}samples"
  sleep 1
done
```

### Trigger Test Alarms

To verify alarms are working:

1. **API Error Alarm**: Send invalid requests to trigger 4XX/5XX errors
2. **Lambda Error Alarm**: Invoke Lambda with invalid input
3. **CPU Alarm**: Generate load on ECS services
4. **Database Alarm**: Create many database connections

## Additional Resources

- [CloudWatch Documentation](https://docs.aws.amazon.com/cloudwatch/)
- [CloudWatch Logs Insights Query Syntax](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CWL_QuerySyntax.html)
- [RDS Performance Insights](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PerfInsights.html)
- [ECS Container Insights](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/ContainerInsights.html)

## Summary

The monitoring setup provides comprehensive observability for:

✅ API Gateway requests, errors, and latency  
✅ Lambda function invocations, errors, and duration  
✅ ECS service CPU and memory utilization  
✅ RDS database connections, CPU, memory, and query latency  
✅ Centralized dashboard for all metrics  
✅ Critical alarms with SNS notifications  
✅ Log aggregation with 7-day retention  
✅ Performance Insights for database optimization  
✅ Container Insights for ECS services  

This ensures you can quickly identify and resolve issues before they impact users.
