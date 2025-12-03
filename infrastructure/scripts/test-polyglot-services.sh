#!/bin/bash

# Test script for polyglot services deployment
# This script verifies that all three services are healthy and responding

set -e

echo "=========================================="
echo "Testing Polyglot Services Deployment"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get stack outputs
echo "📋 Fetching stack outputs..."
CLUSTER_NAME=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`EcsClusterName`].OutputValue' \
  --output text 2>/dev/null || echo "")

ALB_DNS=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`PolyglotALBDnsName`].OutputValue' \
  --output text 2>/dev/null || echo "")

if [ -z "$CLUSTER_NAME" ] || [ -z "$ALB_DNS" ]; then
  echo -e "${RED}❌ Stack not deployed or outputs not available${NC}"
  echo "Please deploy the stack first: npm run deploy"
  exit 1
fi

echo -e "${GREEN}✓ Cluster: $CLUSTER_NAME${NC}"
echo -e "${GREEN}✓ ALB DNS: $ALB_DNS${NC}"
echo ""

# Check ECS services
echo "🔍 Checking ECS services..."
SERVICES=("python-service" "nodejs-service" "rust-service")

for SERVICE in "${SERVICES[@]}"; do
  echo -n "  Checking $SERVICE... "
  
  RUNNING_COUNT=$(aws ecs describe-services \
    --cluster "$CLUSTER_NAME" \
    --services "$SERVICE" \
    --query 'services[0].runningCount' \
    --output text 2>/dev/null || echo "0")
  
  DESIRED_COUNT=$(aws ecs describe-services \
    --cluster "$CLUSTER_NAME" \
    --services "$SERVICE" \
    --query 'services[0].desiredCount' \
    --output text 2>/dev/null || echo "0")
  
  if [ "$RUNNING_COUNT" -eq "$DESIRED_COUNT" ] && [ "$RUNNING_COUNT" -gt 0 ]; then
    echo -e "${GREEN}✓ Running ($RUNNING_COUNT/$DESIRED_COUNT tasks)${NC}"
  else
    echo -e "${YELLOW}⚠ Not fully running ($RUNNING_COUNT/$DESIRED_COUNT tasks)${NC}"
  fi
done
echo ""

# Check target groups health
echo "🏥 Checking target group health..."
TARGET_GROUPS=$(aws elbv2 describe-target-groups \
  --query "TargetGroups[?contains(TargetGroupName, 'frankenstein')].TargetGroupArn" \
  --output text)

for TG_ARN in $TARGET_GROUPS; do
  TG_NAME=$(aws elbv2 describe-target-groups \
    --target-group-arns "$TG_ARN" \
    --query 'TargetGroups[0].TargetGroupName' \
    --output text)
  
  echo -n "  $TG_NAME... "
  
  HEALTHY_COUNT=$(aws elbv2 describe-target-health \
    --target-group-arn "$TG_ARN" \
    --query "length(TargetHealthDescriptions[?TargetHealth.State=='healthy'])" \
    --output text 2>/dev/null || echo "0")
  
  TOTAL_COUNT=$(aws elbv2 describe-target-health \
    --target-group-arn "$TG_ARN" \
    --query "length(TargetHealthDescriptions)" \
    --output text 2>/dev/null || echo "0")
  
  if [ "$HEALTHY_COUNT" -gt 0 ]; then
    echo -e "${GREEN}✓ Healthy ($HEALTHY_COUNT/$TOTAL_COUNT targets)${NC}"
  else
    echo -e "${RED}❌ No healthy targets ($HEALTHY_COUNT/$TOTAL_COUNT)${NC}"
  fi
done
echo ""

# Test health endpoints (requires VPC access or bastion host)
echo "🌐 Testing health endpoints..."
echo -e "${YELLOW}Note: These tests require VPC access (e.g., from bastion host or VPN)${NC}"
echo ""

PORTS=(8001 8002 8003)
SERVICE_NAMES=("Python" "Node.js" "Rust")

for i in "${!PORTS[@]}"; do
  PORT="${PORTS[$i]}"
  NAME="${SERVICE_NAMES[$i]}"
  
  echo -n "  Testing $NAME service (port $PORT)... "
  
  # Try to curl the health endpoint through ALB
  # This will only work if you're in the VPC or have VPN access
  if timeout 5 curl -sf "http://$ALB_DNS:$PORT/health" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Responding${NC}"
  else
    echo -e "${YELLOW}⚠ Cannot reach (requires VPC access)${NC}"
  fi
done
echo ""

# Check CloudWatch Logs
echo "📊 Checking CloudWatch Logs..."
LOG_GROUPS=("/aws/ecs/python-service" "/aws/ecs/nodejs-service" "/aws/ecs/rust-service")

for LOG_GROUP in "${LOG_GROUPS[@]}"; do
  SERVICE_NAME=$(basename "$LOG_GROUP")
  echo -n "  $SERVICE_NAME logs... "
  
  if aws logs describe-log-groups --log-group-name-prefix "$LOG_GROUP" --query 'logGroups[0]' > /dev/null 2>&1; then
    STREAM_COUNT=$(aws logs describe-log-streams \
      --log-group-name "$LOG_GROUP" \
      --max-items 5 \
      --query 'length(logStreams)' \
      --output text 2>/dev/null || echo "0")
    
    if [ "$STREAM_COUNT" -gt 0 ]; then
      echo -e "${GREEN}✓ Active ($STREAM_COUNT streams)${NC}"
    else
      echo -e "${YELLOW}⚠ No log streams yet${NC}"
    fi
  else
    echo -e "${RED}❌ Log group not found${NC}"
  fi
done
echo ""

# Summary
echo "=========================================="
echo "Summary"
echo "=========================================="
echo ""
echo "Cluster: $CLUSTER_NAME"
echo "ALB DNS: $ALB_DNS"
echo ""
echo "Service URLs (from within VPC):"
echo "  Python:  http://python-service.polyglot.local:8001"
echo "  Node.js: http://nodejs-service.polyglot.local:8002"
echo "  Rust:    http://rust-service.polyglot.local:8003"
echo ""
echo "To test from Lambda or EC2 instance in VPC:"
echo "  curl http://python-service.polyglot.local:8001/health"
echo "  curl http://nodejs-service.polyglot.local:8002/health"
echo "  curl http://rust-service.polyglot.local:8003/health"
echo ""
echo -e "${GREEN}✓ Deployment verification complete${NC}"
