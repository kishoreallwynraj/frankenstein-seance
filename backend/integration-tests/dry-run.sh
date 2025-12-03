#!/bin/bash

# Dry-run script for integration tests
# Tests basic functionality without running full test suite

set -e

echo "========================================="
echo "Integration Tests - Dry Run"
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
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0

# Function to run a check
run_check() {
    local name=$1
    local command=$2
    
    ((TOTAL_CHECKS++))
    
    echo -e "${BLUE}[$TOTAL_CHECKS]${NC} $name"
    
    if eval "$command" &> /dev/null; then
        echo -e "    ${GREEN}✓ PASS${NC}"
        ((PASSED_CHECKS++))
        return 0
    else
        echo -e "    ${RED}✗ FAIL${NC}"
        ((FAILED_CHECKS++))
        return 1
    fi
}

# Function to run a check with output
run_check_with_output() {
    local name=$1
    local command=$2
    
    ((TOTAL_CHECKS++))
    
    echo -e "${BLUE}[$TOTAL_CHECKS]${NC} $name"
    
    local output=$(eval "$command" 2>&1)
    local exit_code=$?
    
    if [ $exit_code -eq 0 ]; then
        echo -e "    ${GREEN}✓ PASS${NC}"
        echo "    Response: ${output:0:100}..."
        ((PASSED_CHECKS++))
        return 0
    else
        echo -e "    ${RED}✗ FAIL${NC}"
        echo "    Error: ${output:0:100}..."
        ((FAILED_CHECKS++))
        return 1
    fi
}

echo "========================================="
echo "Pre-flight Checks"
echo "========================================="
echo ""

# Check dependencies
run_check "Node.js installed" "command -v node"
run_check "npm installed" "command -v npm"
run_check "curl installed" "command -v curl"
run_check "AWS CLI installed" "command -v aws"

echo ""
echo "========================================="
echo "Configuration Validation"
echo "========================================="
echo ""

# Check environment variables
run_check "API_GATEWAY_URL configured" "[ -n '$API_GATEWAY_URL' ] && [[ ! '$API_GATEWAY_URL' == *'your-'* ]]"
run_check "WEBSOCKET_URL configured" "[ -n '$WEBSOCKET_URL' ] && [[ ! '$WEBSOCKET_URL' == *'your-'* ]]"
run_check "DB_HOST configured" "[ -n '$DB_HOST' ] && [[ ! '$DB_HOST' == *'your-'* ]]"
run_check "AWS_REGION configured" "[ -n '$AWS_REGION' ]"

echo ""
echo "========================================="
echo "API Endpoint Tests"
echo "========================================="
echo ""

# Test /samples endpoint
if [[ ! "$API_GATEWAY_URL" == *"your-"* ]]; then
    run_check_with_output "GET /samples" "curl -s -f '${API_GATEWAY_URL}/samples' | jq -r 'length'"
    
    # Test /health endpoint
    run_check_with_output "GET /health" "curl -s -f '${API_GATEWAY_URL}/health' | jq -r '.status'"
else
    echo -e "${YELLOW}Skipping API tests (not configured)${NC}"
fi

echo ""
echo "========================================="
echo "Database Tests"
echo "========================================="
echo ""

# Test database connection
if command -v psql &> /dev/null && [[ ! "$DB_HOST" == *"your-"* ]]; then
    run_check "Database connection" "PGPASSWORD='$DB_PASSWORD' psql -h '$DB_HOST' -p '$DB_PORT' -U '$DB_USER' -d '$DB_NAME' -c 'SELECT 1' -t"
    
    # Test sample_codes table
    run_check_with_output "Query sample_codes table" "PGPASSWORD='$DB_PASSWORD' psql -h '$DB_HOST' -p '$DB_PORT' -U '$DB_USER' -d '$DB_NAME' -c 'SELECT COUNT(*) FROM sample_codes' -t"
else
    echo -e "${YELLOW}Skipping database tests (psql not installed or not configured)${NC}"
fi

echo ""
echo "========================================="
echo "Polyglot Services Tests"
echo "========================================="
echo ""

# Test Python service
if [[ ! "$PYTHON_SERVICE_URL" == *"your-"* ]]; then
    run_check_with_output "Python service health" "curl -s -f '${PYTHON_SERVICE_URL}/health' | jq -r '.status'"
else
    echo -e "${YELLOW}Skipping Python service (not configured)${NC}"
fi

# Test Node.js service
if [[ ! "$NODEJS_SERVICE_URL" == *"your-"* ]]; then
    run_check_with_output "Node.js service health" "curl -s -f '${NODEJS_SERVICE_URL}/health' | jq -r '.status'"
else
    echo -e "${YELLOW}Skipping Node.js service (not configured)${NC}"
fi

# Test Rust service
if [[ ! "$RUST_SERVICE_URL" == *"your-"* ]]; then
    run_check_with_output "Rust service health" "curl -s -f '${RUST_SERVICE_URL}/health' | jq -r '.status'"
else
    echo -e "${YELLOW}Skipping Rust service (not configured)${NC}"
fi

echo ""
echo "========================================="
echo "AWS Services Tests"
echo "========================================="
echo ""

# Test AWS credentials
run_check "AWS credentials valid" "aws sts get-caller-identity"

# Test Bedrock access
run_check "Bedrock accessible" "aws bedrock list-foundation-models --region '$AWS_REGION' --max-results 1"

echo ""
echo "========================================="
echo "Sample Analysis Test"
echo "========================================="
echo ""

# Try a simple analysis
if [[ ! "$API_GATEWAY_URL" == *"your-"* ]]; then
    echo "Submitting sample code for analysis..."
    
    SESSION_ID="dry-run-$(date +%s)"
    
    ANALYSIS_RESPONSE=$(curl -s -X POST "${API_GATEWAY_URL}/analyze" \
        -H "Content-Type: application/json" \
        -d "{
            \"sessionId\": \"$SESSION_ID\",
            \"code\": \"def hello():\\n    print('Hello, World!')\",
            \"filename\": \"test.py\",
            \"language\": \"python\"
        }" 2>&1)
    
    if echo "$ANALYSIS_RESPONSE" | jq -e '.analysisId' &> /dev/null; then
        ANALYSIS_ID=$(echo "$ANALYSIS_RESPONSE" | jq -r '.analysisId')
        echo -e "    ${GREEN}✓ Analysis submitted${NC}"
        echo "    Analysis ID: $ANALYSIS_ID"
        ((PASSED_CHECKS++))
        ((TOTAL_CHECKS++))
        
        # Wait a bit and check status
        echo "    Waiting 3 seconds..."
        sleep 3
        
        # Try to get history
        HISTORY_RESPONSE=$(curl -s "${API_GATEWAY_URL}/history" \
            -H "x-session-id: $SESSION_ID" 2>&1)
        
        if echo "$HISTORY_RESPONSE" | jq -e '.[0].id' &> /dev/null; then
            echo -e "    ${GREEN}✓ History retrieved${NC}"
            ((PASSED_CHECKS++))
        else
            echo -e "    ${YELLOW}⚠ History not yet available${NC}"
        fi
        ((TOTAL_CHECKS++))
    else
        echo -e "    ${RED}✗ Analysis failed${NC}"
        echo "    Response: ${ANALYSIS_RESPONSE:0:200}"
        ((FAILED_CHECKS++))
        ((TOTAL_CHECKS++))
    fi
else
    echo -e "${YELLOW}Skipping analysis test (API not configured)${NC}"
fi

echo ""
echo "========================================="
echo "Summary"
echo "========================================="
echo ""

echo -e "Total Checks: $TOTAL_CHECKS"
echo -e "${GREEN}Passed: $PASSED_CHECKS${NC}"
echo -e "${RED}Failed: $FAILED_CHECKS${NC}"
echo ""

# Calculate percentage
if [ $TOTAL_CHECKS -gt 0 ]; then
    PERCENTAGE=$((PASSED_CHECKS * 100 / TOTAL_CHECKS))
    echo -e "Success Rate: ${PERCENTAGE}%"
    echo ""
fi

# Recommendations
echo "========================================="
echo "Recommendations"
echo "========================================="
echo ""

if [ $FAILED_CHECKS -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed!${NC}"
    echo ""
    echo "Your environment is ready for integration tests."
    echo ""
    echo "Next steps:"
    echo "  1. Run full test suite: ./run-tests.sh"
    echo "  2. Run specific suite: ./run-tests.sh analyze"
    echo "  3. Run with coverage: ./run-tests.sh coverage"
    echo ""
elif [ $PERCENTAGE -ge 70 ]; then
    echo -e "${YELLOW}⚠ Most checks passed ($PERCENTAGE%)${NC}"
    echo ""
    echo "You can run integration tests, but some may fail."
    echo ""
    echo "To fix issues:"
    echo "  1. Review failed checks above"
    echo "  2. Run connectivity test: ./test-connectivity.sh"
    echo "  3. Update .env with correct values"
    echo ""
else
    echo -e "${RED}✗ Many checks failed ($PERCENTAGE%)${NC}"
    echo ""
    echo "Please fix configuration issues before running tests."
    echo ""
    echo "Steps to fix:"
    echo "  1. Run: ./get-endpoints.sh"
    echo "  2. Update .env with correct values"
    echo "  3. Run: ./test-connectivity.sh"
    echo "  4. Run this dry-run again"
    echo ""
fi

# Exit with appropriate code
if [ $FAILED_CHECKS -eq 0 ]; then
    exit 0
else
    exit 1
fi
