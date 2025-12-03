#!/bin/bash

# Test script for async analysis monitoring
# This script verifies that all monitoring components are properly configured

set -e

echo "========================================="
echo "Testing Async Analysis Monitoring Setup"
echo "========================================="
echo ""

# Get stack outputs
echo "1. Retrieving stack outputs..."
DASHBOARD_URL=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' \
  --output text 2>/dev/null || echo "")

ALARM_TOPIC_ARN=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AlarmTopicArn`].OutputValue' \
  --output text 2>/dev/null || echo "")

DLQ_URL=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AnalysisDLQUrl`].OutputValue' \
  --output text 2>/dev/null || echo "")

SNS_TOPIC_ARN=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`AnalysisTopicArn`].OutputValue' \
  --output text 2>/dev/null || echo "")

if [ -z "$DASHBOARD_URL" ]; then
  echo "❌ Stack outputs not found. Has the stack been deployed?"
  exit 1
fi

echo "✅ Stack outputs retrieved"
echo ""

# Check CloudWatch Dashboard
echo "2. Checking CloudWatch Dashboard..."
DASHBOARD_NAME="FrankensteinSeance"
DASHBOARD_EXISTS=$(aws cloudwatch get-dashboard \
  --dashboard-name "$DASHBOARD_NAME" \
  --query 'DashboardName' \
  --output text 2>/dev/null || echo "")

if [ -n "$DASHBOARD_EXISTS" ]; then
  echo "✅ Dashboard exists: $DASHBOARD_NAME"
  echo "   URL: $DASHBOARD_URL"
else
  echo "❌ Dashboard not found: $DASHBOARD_NAME"
  exit 1
fi
echo ""

# Check Alarms
echo "3. Checking CloudWatch Alarms..."
ALARMS=(
  "frankenstein-analysis-dlq-depth"
  "FrankensteinSeance-Orchestrator-LongDuration"
  "FrankensteinSeance-SNS-PublishFailures"
  "FrankensteinSeance-Orchestrator-Errors"
  "FrankensteinSeance-Orchestrator-Throttles"
)

ALARM_COUNT=0
for ALARM_NAME in "${ALARMS[@]}"; do
  ALARM_STATE=$(aws cloudwatch describe-alarms \
    --alarm-names "$ALARM_NAME" \
    --query 'MetricAlarms[0].StateValue' \
    --output text 2>/dev/null || echo "NOT_FOUND")
  
  if [ "$ALARM_STATE" != "NOT_FOUND" ]; then
    echo "✅ Alarm: $ALARM_NAME (State: $ALARM_STATE)"
    ALARM_COUNT=$((ALARM_COUNT + 1))
  else
    echo "❌ Alarm not found: $ALARM_NAME"
  fi
done

echo ""
echo "Found $ALARM_COUNT out of ${#ALARMS[@]} expected alarms"
echo ""

# Check SNS Topic
echo "4. Checking SNS Topic..."
if [ -n "$SNS_TOPIC_ARN" ]; then
  TOPIC_EXISTS=$(aws sns get-topic-attributes \
    --topic-arn "$SNS_TOPIC_ARN" \
    --query 'Attributes.TopicArn' \
    --output text 2>/dev/null || echo "")
  
  if [ -n "$TOPIC_EXISTS" ]; then
    echo "✅ SNS Topic exists: $SNS_TOPIC_ARN"
    
    # Check subscriptions
    SUBSCRIPTION_COUNT=$(aws sns list-subscriptions-by-topic \
      --topic-arn "$SNS_TOPIC_ARN" \
      --query 'length(Subscriptions)' \
      --output text 2>/dev/null || echo "0")
    
    echo "   Subscriptions: $SUBSCRIPTION_COUNT"
  else
    echo "❌ SNS Topic not accessible"
  fi
else
  echo "❌ SNS Topic ARN not found in outputs"
fi
echo ""

# Check DLQ
echo "5. Checking Dead Letter Queue..."
if [ -n "$DLQ_URL" ]; then
  DLQ_DEPTH=$(aws sqs get-queue-attributes \
    --queue-url "$DLQ_URL" \
    --attribute-names ApproximateNumberOfMessages \
    --query 'Attributes.ApproximateNumberOfMessages' \
    --output text 2>/dev/null || echo "ERROR")
  
  if [ "$DLQ_DEPTH" != "ERROR" ]; then
    echo "✅ DLQ exists: $DLQ_URL"
    echo "   Current depth: $DLQ_DEPTH messages"
    
    if [ "$DLQ_DEPTH" -gt 0 ]; then
      echo "   ⚠️  WARNING: DLQ has messages! Investigation required."
    fi
  else
    echo "❌ DLQ not accessible"
  fi
else
  echo "❌ DLQ URL not found in outputs"
fi
echo ""

# Check Alarm Topic
echo "6. Checking Alarm SNS Topic..."
if [ -n "$ALARM_TOPIC_ARN" ]; then
  ALARM_TOPIC_EXISTS=$(aws sns get-topic-attributes \
    --topic-arn "$ALARM_TOPIC_ARN" \
    --query 'Attributes.TopicArn' \
    --output text 2>/dev/null || echo "")
  
  if [ -n "$ALARM_TOPIC_EXISTS" ]; then
    echo "✅ Alarm Topic exists: $ALARM_TOPIC_ARN"
    
    # Check subscriptions
    ALARM_SUB_COUNT=$(aws sns list-subscriptions-by-topic \
      --topic-arn "$ALARM_TOPIC_ARN" \
      --query 'length(Subscriptions)' \
      --output text 2>/dev/null || echo "0")
    
    echo "   Subscriptions: $ALARM_SUB_COUNT"
    
    if [ "$ALARM_SUB_COUNT" -eq 0 ]; then
      echo "   ⚠️  WARNING: No subscriptions! Alarms won't be delivered."
      echo "   Subscribe an email address:"
      echo "   aws sns subscribe --topic-arn $ALARM_TOPIC_ARN --protocol email --notification-endpoint your-email@example.com"
    fi
  else
    echo "❌ Alarm Topic not accessible"
  fi
else
  echo "❌ Alarm Topic ARN not found in outputs"
fi
echo ""

# Test metric queries
echo "7. Testing metric queries..."

# Query SNS metrics
echo "   Querying SNS metrics..."
SNS_TOPIC_NAME=$(echo "$SNS_TOPIC_ARN" | awk -F: '{print $NF}')
SNS_METRICS=$(aws cloudwatch list-metrics \
  --namespace AWS/SNS \
  --dimensions Name=TopicName,Value="$SNS_TOPIC_NAME" \
  --query 'length(Metrics)' \
  --output text 2>/dev/null || echo "0")

if [ "$SNS_METRICS" -gt 0 ]; then
  echo "   ✅ Found $SNS_METRICS SNS metrics"
else
  echo "   ⚠️  No SNS metrics found yet (normal for new deployments)"
fi

# Query Lambda metrics
echo "   Querying Lambda metrics..."
LAMBDA_METRICS=$(aws cloudwatch list-metrics \
  --namespace AWS/Lambda \
  --dimensions Name=FunctionName,Value=FrankensteinStack-Orchestrator \
  --query 'length(Metrics)' \
  --output text 2>/dev/null || echo "0")

if [ "$LAMBDA_METRICS" -gt 0 ]; then
  echo "   ✅ Found $LAMBDA_METRICS Lambda metrics"
else
  echo "   ⚠️  No Lambda metrics found yet (normal for new deployments)"
fi

# Query SQS metrics
echo "   Querying SQS metrics..."
DLQ_NAME=$(echo "$DLQ_URL" | awk -F/ '{print $NF}')
SQS_METRICS=$(aws cloudwatch list-metrics \
  --namespace AWS/SQS \
  --dimensions Name=QueueName,Value="$DLQ_NAME" \
  --query 'length(Metrics)' \
  --output text 2>/dev/null || echo "0")

if [ "$SQS_METRICS" -gt 0 ]; then
  echo "   ✅ Found $SQS_METRICS SQS metrics"
else
  echo "   ⚠️  No SQS metrics found yet (normal for new deployments)"
fi

echo ""

# Summary
echo "========================================="
echo "Monitoring Setup Summary"
echo "========================================="
echo ""
echo "Dashboard: $DASHBOARD_URL"
echo "Alarms: $ALARM_COUNT configured"
echo "SNS Topic: $SNS_TOPIC_ARN"
echo "DLQ: $DLQ_URL (Depth: ${DLQ_DEPTH:-unknown})"
echo "Alarm Topic: $ALARM_TOPIC_ARN"
echo ""

if [ "$ALARM_COUNT" -eq ${#ALARMS[@]} ] && [ -n "$DASHBOARD_EXISTS" ]; then
  echo "✅ All monitoring components are properly configured!"
  echo ""
  echo "Next steps:"
  echo "1. Subscribe to alarm topic for notifications:"
  echo "   aws sns subscribe --topic-arn $ALARM_TOPIC_ARN --protocol email --notification-endpoint your-email@example.com"
  echo ""
  echo "2. View the dashboard:"
  echo "   $DASHBOARD_URL"
  echo ""
  echo "3. Test the async flow and monitor metrics"
  exit 0
else
  echo "⚠️  Some monitoring components are missing or not configured"
  echo "Please review the output above for details"
  exit 1
fi
