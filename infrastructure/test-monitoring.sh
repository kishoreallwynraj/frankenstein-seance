#!/bin/bash

# Test CloudWatch Monitoring Setup
# This script verifies that monitoring is properly configured

set -e

echo "=========================================="
echo "Testing CloudWatch Monitoring Setup"
echo "=========================================="
echo ""

# Get stack outputs
echo "📊 Fetching stack outputs..."
STACK_NAME="FrankensteinStack"

API_URL=$(aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' \
  --output text 2>/dev/null || echo "")

DASHBOARD_URL=$(aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' \
  --output text 2>/dev/null || echo "")

ALARM_TOPIC_ARN=$(aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --query 'Stacks[0].Outputs[?OutputKey==`AlarmTopicArn`].OutputValue' \
  --output text 2>/dev/null || echo "")

if [ -z "$API_URL" ]; then
  echo "❌ Error: Could not fetch stack outputs. Is the stack deployed?"
  exit 1
fi

echo "✅ Stack outputs retrieved"
echo ""

# Check CloudWatch Dashboard
echo "📈 Checking CloudWatch Dashboard..."
DASHBOARD_NAME="FrankensteinSeance"

aws cloudwatch get-dashboard --dashboard-name $DASHBOARD_NAME > /dev/null 2>&1
if [ $? -eq 0 ]; then
  echo "✅ Dashboard '$DASHBOARD_NAME' exists"
  echo "   URL: $DASHBOARD_URL"
else
  echo "❌ Dashboard '$DASHBOARD_NAME' not found"
fi
echo ""

# Check SNS Topic
echo "📧 Checking SNS Alarm Topic..."
if [ -n "$ALARM_TOPIC_ARN" ]; then
  TOPIC_EXISTS=$(aws sns get-topic-attributes --topic-arn $ALARM_TOPIC_ARN 2>/dev/null || echo "")
  if [ -n "$TOPIC_EXISTS" ]; then
    echo "✅ SNS Topic exists: $ALARM_TOPIC_ARN"
    
    # Check subscriptions
    SUBSCRIPTIONS=$(aws sns list-subscriptions-by-topic --topic-arn $ALARM_TOPIC_ARN --query 'Subscriptions[].{Protocol:Protocol,Endpoint:Endpoint,Status:SubscriptionArn}' --output table)
    echo ""
    echo "   Subscriptions:"
    echo "$SUBSCRIPTIONS"
  else
    echo "❌ SNS Topic not found"
  fi
else
  echo "❌ SNS Topic ARN not available"
fi
echo ""

# Check CloudWatch Alarms
echo "🚨 Checking CloudWatch Alarms..."
ALARM_PREFIX="FrankensteinSeance-"

ALARMS=$(aws cloudwatch describe-alarms --alarm-name-prefix $ALARM_PREFIX --query 'MetricAlarms[].{Name:AlarmName,State:StateValue}' --output table)

if [ -n "$ALARMS" ]; then
  echo "✅ Alarms configured:"
  echo "$ALARMS"
else
  echo "❌ No alarms found with prefix '$ALARM_PREFIX'"
fi
echo ""

# Check Log Groups
echo "📝 Checking CloudWatch Log Groups..."
LOG_GROUPS=(
  "/aws/apigateway/frankenstein-seance"
  "/aws/apigateway/frankenstein-seance-websocket"
  "/aws/lambda/UploadHandler"
  "/aws/lambda/Orchestrator"
  "/aws/lambda/HistoryHandler"
  "/aws/lambda/SamplesHandler"
)

for LOG_GROUP in "${LOG_GROUPS[@]}"; do
  EXISTS=$(aws logs describe-log-groups --log-group-name-prefix "$LOG_GROUP" --query 'logGroups[0].logGroupName' --output text 2>/dev/null || echo "")
  if [ "$EXISTS" == "$LOG_GROUP" ]; then
    echo "✅ Log group exists: $LOG_GROUP"
  else
    echo "⚠️  Log group not found: $LOG_GROUP (may not exist until first use)"
  fi
done
echo ""

# Generate test traffic
echo "🔄 Generating test traffic to populate metrics..."
echo "   Sending 10 requests to /samples endpoint..."

for i in {1..10}; do
  RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" "${API_URL}samples")
  if [ "$RESPONSE" == "200" ]; then
    echo -n "✓"
  else
    echo -n "✗($RESPONSE)"
  fi
  sleep 1
done
echo ""
echo "✅ Test traffic generated"
echo ""

# Check for recent metrics
echo "📊 Checking for recent API Gateway metrics..."
sleep 5  # Wait for metrics to propagate

METRIC_DATA=$(aws cloudwatch get-metric-statistics \
  --namespace AWS/ApiGateway \
  --metric-name Count \
  --dimensions Name=ApiName,Value="Frankenstein Seance API" \
  --start-time $(date -u -d '10 minutes ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Sum \
  --query 'Datapoints[0].Sum' \
  --output text 2>/dev/null || echo "")

if [ -n "$METRIC_DATA" ] && [ "$METRIC_DATA" != "None" ]; then
  echo "✅ Metrics are being collected (Count: $METRIC_DATA)"
else
  echo "⚠️  No recent metrics found (may take 5-10 minutes to appear)"
fi
echo ""

# Summary
echo "=========================================="
echo "Monitoring Test Summary"
echo "=========================================="
echo ""
echo "Dashboard URL:"
echo "  $DASHBOARD_URL"
echo ""
echo "To subscribe to alarms via email:"
echo "  aws sns subscribe \\"
echo "    --topic-arn $ALARM_TOPIC_ARN \\"
echo "    --protocol email \\"
echo "    --notification-endpoint your-email@example.com"
echo ""
echo "To view logs:"
echo "  aws logs tail /aws/lambda/Orchestrator --follow"
echo ""
echo "To query logs with Insights:"
echo "  aws logs start-query \\"
echo "    --log-group-name /aws/lambda/Orchestrator \\"
echo "    --start-time \$(date -u -d '1 hour ago' +%s) \\"
echo "    --end-time \$(date -u +%s) \\"
echo "    --query-string 'fields @timestamp, @message | filter @message like /ERROR/ | sort @timestamp desc'"
echo ""
echo "✅ Monitoring test complete!"
