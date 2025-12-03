#!/bin/bash

# Async Flow Setup Verification Script
# Verifies that infrastructure is ready for async flow integration tests

set -e

echo "========================================="
echo "Async Flow Setup Verification"
echo "========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHECKS_PASSED=0
CHECKS_FAILED=0

# Function to check and report
check_item() {
    local description=$1
    local command=$2
    
    echo -n "Checking: $description... "
    
    if eval "$command" > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC}"
        ((CHECKS_PASSED++))
        return 0
    else
        echo -e "${RED}✗${NC}"
        ((CHECKS_FAILED++))
        return 1
    fi
}

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
    echo -e "${GREEN}✓ Environment variables loaded from .env${NC}"
else
    echo -e "${YELLOW}⚠ No .env file found. Using defaults.${NC}"
fi

echo ""
echo "1. Infrastructure Components"
echo "----------------------------"

# Check SNS topic
check_item "SNS topic exists" \
    "aws sns list-topics --output text | grep -q 'analysis-queue'"

# Check Lambda function
check_item "Orchestrator Lambda exists" \
    "aws lambda get-function --function-name FrankensteinStack-Orchestrator"

# Check API Gateway
if [ -n "$API_GATEWAY_URL" ]; then
    check_item "API Gateway accessible" \
        "curl -s -o /dev/null -w '%{http_code}' $API_GATEWAY_URL/samples | grep -q '200'"
else
    echo -e "${YELLOW}⚠ API_GATEWAY_URL not set, skipping check${NC}"
fi

# Check WebSocket API
if [ -n "$WEBSOCKET_URL" ]; then
    echo -n "Checking: WebSocket API exists... "
    if aws apigatewayv2 get-apis --output text | grep -q 'WebSocket'; then
        echo -e "${GREEN}✓${NC}"
        ((CHECKS_PASSED++))
    else
        echo -e "${RED}✗${NC}"
        ((CHECKS_FAILED++))
    fi
else
    echo -e "${YELLOW}⚠ WEBSOCKET_URL not set, skipping check${NC}"
fi

echo ""
echo "2. SNS Configuration"
echo "--------------------"

# Check Lambda has SNS trigger
echo -n "Checking: Lambda has SNS trigger... "
if aws lambda list-event-source-mappings --function-name FrankensteinStack-Orchestrator --output text 2>/dev/null | grep -q 'SNS'; then
    echo -e "${GREEN}✓${NC}"
    ((CHECKS_PASSED++))
else
    # Try checking SNS subscriptions instead
    if aws sns list-subscriptions --output text 2>/dev/null | grep -q 'Orchestrator'; then
        echo -e "${GREEN}✓${NC}"
        ((CHECKS_PASSED++))
    else
        echo -e "${RED}✗${NC}"
        ((CHECKS_FAILED++))
    fi
fi

# Check Dead Letter Queue
echo -n "Checking: Dead Letter Queue exists... "
if aws sqs list-queues --output text 2>/dev/null | grep -q 'dlq\|dead-letter'; then
    echo -e "${GREEN}✓${NC}"
    ((CHECKS_PASSED++))
else
    echo -e "${YELLOW}⚠ (Optional)${NC}"
fi

echo ""
echo "3. Database Configuration"
echo "-------------------------"

# Check database connection
if [ -n "$DB_HOST" ] && [ -n "$DB_USER" ] && [ -n "$DB_PASSWORD" ]; then
    check_item "Database connection" \
        "PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -U $DB_USER -d ${DB_NAME:-frankenstein_seance} -c 'SELECT 1' -t"
    
    # Check for queued_at column
    echo -n "Checking: Database has queued_at column... "
    if PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -U $DB_USER -d ${DB_NAME:-frankenstein_seance} -c "\d analyses" -t 2>/dev/null | grep -q 'queued_at'; then
        echo -e "${GREEN}✓${NC}"
        ((CHECKS_PASSED++))
    else
        echo -e "${RED}✗${NC}"
        echo -e "${YELLOW}  Run migration: database/migrations/003_add_queued_at_timestamp.sql${NC}"
        ((CHECKS_FAILED++))
    fi
    
    # Check for queued status
    echo -n "Checking: Database supports 'queued' status... "
    if PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -U $DB_USER -d ${DB_NAME:-frankenstein_seance} -c "\d analyses" -t 2>/dev/null | grep -q 'queued'; then
        echo -e "${GREEN}✓${NC}"
        ((CHECKS_PASSED++))
    else
        echo -e "${RED}✗${NC}"
        echo -e "${YELLOW}  Run migration: database/migrations/003_add_queued_at_timestamp.sql${NC}"
        ((CHECKS_FAILED++))
    fi
else
    echo -e "${YELLOW}⚠ Database credentials not set, skipping checks${NC}"
fi

echo ""
echo "4. Lambda Configuration"
echo "-----------------------"

# Check Lambda timeout
echo -n "Checking: Lambda timeout >= 300 seconds... "
TIMEOUT=$(aws lambda get-function-configuration --function-name FrankensteinStack-Orchestrator --query 'Timeout' --output text 2>/dev/null)
if [ -n "$TIMEOUT" ] && [ "$TIMEOUT" -ge 300 ]; then
    echo -e "${GREEN}✓ ($TIMEOUT seconds)${NC}"
    ((CHECKS_PASSED++))
else
    echo -e "${YELLOW}⚠ ($TIMEOUT seconds - recommended: 300)${NC}"
fi

# Check Lambda has database access
echo -n "Checking: Lambda has database credentials... "
if aws lambda get-function-configuration --function-name FrankensteinStack-Orchestrator --query 'Environment.Variables' --output text 2>/dev/null | grep -q 'DB_SECRET_ARN\|DATABASE'; then
    echo -e "${GREEN}✓${NC}"
    ((CHECKS_PASSED++))
else
    echo -e "${RED}✗${NC}"
    ((CHECKS_FAILED++))
fi

# Check Lambda has SNS permissions
echo -n "Checking: Lambda has SNS permissions... "
if aws lambda get-policy --function-name FrankensteinStack-Orchestrator 2>/dev/null | grep -q 'sns'; then
    echo -e "${GREEN}✓${NC}"
    ((CHECKS_PASSED++))
else
    echo -e "${YELLOW}⚠ (May be inherited from role)${NC}"
fi

echo ""
echo "5. Monitoring Setup"
echo "-------------------"

# Check CloudWatch log groups
check_item "API Lambda log group exists" \
    "aws logs describe-log-groups --log-group-name-prefix '/aws/lambda/FrankensteinStack-AnalyzeHandler'"

check_item "Orchestrator Lambda log group exists" \
    "aws logs describe-log-groups --log-group-name-prefix '/aws/lambda/FrankensteinStack-Orchestrator'"

# Check for alarms
echo -n "Checking: CloudWatch alarms configured... "
if aws cloudwatch describe-alarms --output text 2>/dev/null | grep -q 'frankenstein\|analysis'; then
    echo -e "${GREEN}✓${NC}"
    ((CHECKS_PASSED++))
else
    echo -e "${YELLOW}⚠ (Recommended but optional)${NC}"
fi

echo ""
echo "========================================="
echo "Summary"
echo "========================================="
echo ""

TOTAL_CHECKS=$((CHECKS_PASSED + CHECKS_FAILED))
echo "Checks passed: $CHECKS_PASSED"
echo "Checks failed: $CHECKS_FAILED"
echo "Total checks:  $TOTAL_CHECKS"
echo ""

if [ $CHECKS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed! Ready to run async flow tests.${NC}"
    echo ""
    echo "Run tests with:"
    echo "  ./run-tests.sh async"
    exit 0
else
    echo -e "${RED}✗ Some checks failed. Please fix the issues above.${NC}"
    echo ""
    echo "Common fixes:"
    echo "  1. Deploy infrastructure: cd infrastructure && npm run deploy"
    echo "  2. Run database migrations: cd database/migrations && ./run-migrations.sh"
    echo "  3. Configure environment: cp .env.example .env && edit .env"
    echo "  4. Verify AWS credentials: aws sts get-caller-identity"
    exit 1
fi
