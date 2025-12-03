#!/bin/bash

# Script to test connectivity to all backend services
# Run this before executing integration tests

set -e

echo "========================================="
echo "Backend Services - Connectivity Test"
echo "========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Load environment variables
if [ ! -f .env ]; then
    echo -e "${RED}Error: .env file not found${NC}"
    echo "Run ./get-endpoints.sh first to generate .env"
    exit 1
fi

echo "Loading configuration from .env..."
export $(cat .env | grep -v '^#' | xargs)
echo -e "${GREEN}✓ Configuration loaded${NC}"
echo ""

# Counters
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Test results array
declare -a FAILED_SERVICES

# Function to test HTTP endpoint
test_http() {
    local name=$1
    local url=$2
    local expected_status=${3:-200}
    
    ((TOTAL_TESTS++))
    
    echo -n "Testing $name... "
    
    if [ -z "$url" ] || [ "$url" = "http://your-alb-endpoint.us-east-1.elb.amazonaws.com:8001" ] || [[ "$url" == *"your-"* ]]; then
        echo -e "${YELLOW}SKIP${NC} (not configured)"
        return
    fi
    
    local response=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 5 --max-time 10 "$url" 2>/dev/null || echo "000")
    
    if [ "$response" = "$expected_status" ] || [ "$response" = "200" ] || [ "$response" = "404" ]; then
        echo -e "${GREEN}✓ OK${NC} (HTTP $response)"
        ((PASSED_TESTS++))
    else
        echo -e "${RED}✗ FAIL${NC} (HTTP $response)"
        ((FAILED_TESTS++))
        FAILED_SERVICES+=("$name")
    fi
}

# Function to test WebSocket endpoint
test_websocket() {
    local name=$1
    local url=$2
    
    ((TOTAL_TESTS++))
    
    echo -n "Testing $name... "
    
    if [ -z "$url" ] || [[ "$url" == *"your-"* ]]; then
        echo -e "${YELLOW}SKIP${NC} (not configured)"
        return
    fi
    
    # Check if wscat is installed
    if ! command -v wscat &> /dev/null; then
        echo -e "${YELLOW}SKIP${NC} (wscat not installed)"
        echo "  Install with: npm install -g wscat"
        return
    fi
    
    # Try to connect to WebSocket
    if timeout 5 wscat -c "$url" --execute "exit" &> /dev/null; then
        echo -e "${GREEN}✓ OK${NC}"
        ((PASSED_TESTS++))
    else
        echo -e "${RED}✗ FAIL${NC}"
        ((FAILED_TESTS++))
        FAILED_SERVICES+=("$name")
    fi
}

# Function to test database connection
test_database() {
    local name=$1
    
    ((TOTAL_TESTS++))
    
    echo -n "Testing $name... "
    
    if [ -z "$DB_HOST" ] || [[ "$DB_HOST" == *"your-"* ]]; then
        echo -e "${YELLOW}SKIP${NC} (not configured)"
        return
    fi
    
    # Check if psql is installed
    if ! command -v psql &> /dev/null; then
        echo -e "${YELLOW}SKIP${NC} (psql not installed)"
        echo "  Install with: sudo apt-get install postgresql-client"
        return
    fi
    
    # Try to connect to database
    if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1" &> /dev/null; then
        echo -e "${GREEN}✓ OK${NC}"
        ((PASSED_TESTS++))
    else
        echo -e "${RED}✗ FAIL${NC}"
        ((FAILED_TESTS++))
        FAILED_SERVICES+=("$name")
    fi
}

# Function to test AWS Bedrock
test_bedrock() {
    local name=$1
    
    ((TOTAL_TESTS++))
    
    echo -n "Testing $name... "
    
    # Check if AWS CLI is installed
    if ! command -v aws &> /dev/null; then
        echo -e "${YELLOW}SKIP${NC} (AWS CLI not installed)"
        return
    fi
    
    # Check AWS credentials
    if ! aws sts get-caller-identity &> /dev/null; then
        echo -e "${RED}✗ FAIL${NC} (AWS credentials not configured)"
        ((FAILED_TESTS++))
        FAILED_SERVICES+=("$name")
        return
    fi
    
    # Try to list Bedrock models
    if aws bedrock list-foundation-models --region "$AWS_REGION" &> /dev/null; then
        echo -e "${GREEN}✓ OK${NC}"
        ((PASSED_TESTS++))
    else
        echo -e "${RED}✗ FAIL${NC}"
        ((FAILED_TESTS++))
        FAILED_SERVICES+=("$name")
    fi
}

echo "========================================="
echo "Testing API Gateway"
echo "========================================="
echo ""

test_http "REST API - /samples" "${API_GATEWAY_URL}/samples" 200
test_http "REST API - /health" "${API_GATEWAY_URL}/health" 200
test_websocket "WebSocket API" "$WEBSOCKET_URL"

echo ""
echo "========================================="
echo "Testing Database"
echo "========================================="
echo ""

test_database "PostgreSQL Connection"

echo ""
echo "========================================="
echo "Testing Polyglot Services"
echo "========================================="
echo ""

test_http "Python Service" "${PYTHON_SERVICE_URL}/health" 200
test_http "Node.js Service" "${NODEJS_SERVICE_URL}/health" 200
test_http "Rust Service" "${RUST_SERVICE_URL}/health" 200

echo ""
echo "========================================="
echo "Testing AWS Services"
echo "========================================="
echo ""

test_bedrock "AWS Bedrock"

echo ""
echo "========================================="
echo "Summary"
echo "========================================="
echo ""

echo -e "Total Tests: $TOTAL_TESTS"
echo -e "${GREEN}Passed: $PASSED_TESTS${NC}"
echo -e "${RED}Failed: $FAILED_TESTS${NC}"
echo ""

# Calculate percentage
if [ $TOTAL_TESTS -gt 0 ]; then
    PERCENTAGE=$((PASSED_TESTS * 100 / TOTAL_TESTS))
    echo -e "Success Rate: ${PERCENTAGE}%"
    echo ""
fi

# Show failed services
if [ $FAILED_TESTS -gt 0 ]; then
    echo -e "${RED}Failed Services:${NC}"
    for service in "${FAILED_SERVICES[@]}"; do
        echo -e "  ${RED}✗${NC} $service"
    done
    echo ""
    
    echo "========================================="
    echo "Troubleshooting"
    echo "========================================="
    echo ""
    
    echo "Common issues:"
    echo ""
    echo "1. API Gateway not accessible:"
    echo "   - Check if stack is deployed"
    echo "   - Verify API Gateway URL in .env"
    echo "   - Check security groups and network access"
    echo ""
    echo "2. Database connection failed:"
    echo "   - Verify database credentials"
    echo "   - Check security group allows your IP"
    echo "   - Ensure database is in public subnet or use VPN"
    echo ""
    echo "3. Polyglot services not accessible:"
    echo "   - Services may be in private subnet"
    echo "   - Use VPN, bastion host, or run from EC2"
    echo "   - Check ECS service status"
    echo ""
    echo "4. Bedrock not accessible:"
    echo "   - Check AWS credentials: aws sts get-caller-identity"
    echo "   - Verify IAM permissions for Bedrock"
    echo "   - Check if Bedrock is available in your region"
    echo ""
    
    exit 1
else
    echo -e "${GREEN}✓ All services are accessible!${NC}"
    echo ""
    echo "You can now run the integration tests:"
    echo "  ./run-tests.sh"
    echo ""
    exit 0
fi
