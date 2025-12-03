#!/bin/bash

# Integration Tests Runner Script
# Runs all backend integration tests with proper configuration

set -e

echo "========================================="
echo "Backend Integration Tests"
echo "========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}Warning: .env file not found. Using default configuration.${NC}"
    echo "Create a .env file with your test configuration for better results."
    echo ""
fi

# Load environment variables if .env exists
if [ -f .env ]; then
    echo "Loading environment variables from .env..."
    export $(cat .env | grep -v '^#' | xargs)
    echo -e "${GREEN}✓ Environment variables loaded${NC}"
    echo ""
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    echo -e "${GREEN}✓ Dependencies installed${NC}"
    echo ""
fi

# Function to run specific test suite
run_test_suite() {
    local test_file=$1
    local test_name=$2
    
    echo "----------------------------------------"
    echo "Running: $test_name"
    echo "----------------------------------------"
    
    if npm test -- tests/$test_file --verbose; then
        echo -e "${GREEN}✓ $test_name passed${NC}"
        return 0
    else
        echo -e "${RED}✗ $test_name failed${NC}"
        return 1
    fi
}

# Parse command line arguments
TEST_SUITE=${1:-all}
VERBOSE=${2:-false}

case $TEST_SUITE in
    analyze)
        echo "Running /analyze endpoint tests..."
        run_test_suite "analyze-endpoint.test.ts" "Analyze Endpoint Tests"
        ;;
    
    samples)
        echo "Running /samples endpoint tests..."
        run_test_suite "samples-endpoint.test.ts" "Samples Endpoint Tests"
        ;;
    
    upload)
        echo "Running /upload endpoint tests..."
        run_test_suite "upload-endpoint.test.ts" "Upload Endpoint Tests"
        ;;
    
    history)
        echo "Running /history endpoint tests..."
        run_test_suite "history-endpoint.test.ts" "History Endpoint Tests"
        ;;
    
    websocket)
        echo "Running WebSocket tests..."
        run_test_suite "websocket.test.ts" "WebSocket Tests"
        ;;
    
    database)
        echo "Running database tests..."
        run_test_suite "database.test.ts" "Database Tests"
        ;;
    
    polyglot)
        echo "Running polyglot services tests..."
        run_test_suite "polyglot-services.test.ts" "Polyglot Services Tests"
        ;;
    
    bedrock)
        echo "Running Bedrock integration tests..."
        run_test_suite "bedrock.test.ts" "Bedrock Integration Tests"
        ;;
    
    async)
        echo "Running async flow integration tests..."
        run_test_suite "async-flow.test.ts" "Async Flow Integration Tests"
        ;;
    
    all)
        echo "Running all integration tests..."
        echo ""
        
        FAILED_TESTS=()
        
        # Run each test suite
        run_test_suite "analyze-endpoint.test.ts" "Analyze Endpoint Tests" || FAILED_TESTS+=("analyze")
        echo ""
        
        run_test_suite "samples-endpoint.test.ts" "Samples Endpoint Tests" || FAILED_TESTS+=("samples")
        echo ""
        
        run_test_suite "upload-endpoint.test.ts" "Upload Endpoint Tests" || FAILED_TESTS+=("upload")
        echo ""
        
        run_test_suite "history-endpoint.test.ts" "History Endpoint Tests" || FAILED_TESTS+=("history")
        echo ""
        
        run_test_suite "websocket.test.ts" "WebSocket Tests" || FAILED_TESTS+=("websocket")
        echo ""
        
        run_test_suite "database.test.ts" "Database Tests" || FAILED_TESTS+=("database")
        echo ""
        
        run_test_suite "polyglot-services.test.ts" "Polyglot Services Tests" || FAILED_TESTS+=("polyglot")
        echo ""
        
        run_test_suite "bedrock.test.ts" "Bedrock Integration Tests" || FAILED_TESTS+=("bedrock")
        echo ""
        
        run_test_suite "async-flow.test.ts" "Async Flow Integration Tests" || FAILED_TESTS+=("async")
        echo ""
        
        # Summary
        echo "========================================="
        echo "Test Summary"
        echo "========================================="
        
        if [ ${#FAILED_TESTS[@]} -eq 0 ]; then
            echo -e "${GREEN}All tests passed! ✓${NC}"
            exit 0
        else
            echo -e "${RED}Some tests failed:${NC}"
            for test in "${FAILED_TESTS[@]}"; do
                echo -e "${RED}  ✗ $test${NC}"
            done
            exit 1
        fi
        ;;
    
    coverage)
        echo "Running tests with coverage..."
        npm run test:coverage
        echo ""
        echo "Coverage report generated in coverage/ directory"
        ;;
    
    *)
        echo "Usage: ./run-tests.sh [test-suite] [verbose]"
        echo ""
        echo "Test suites:"
        echo "  analyze   - /analyze endpoint tests"
        echo "  samples   - /samples endpoint tests"
        echo "  upload    - /upload endpoint tests"
        echo "  history   - /history endpoint tests"
        echo "  websocket - WebSocket connection tests"
        echo "  database  - Database operations tests"
        echo "  polyglot  - Polyglot services tests"
        echo "  bedrock   - Bedrock integration tests"
        echo "  async     - Async flow integration tests (SNS + Lambda + WebSocket + DB)"
        echo "  all       - Run all tests (default)"
        echo "  coverage  - Run tests with coverage report"
        echo ""
        echo "Examples:"
        echo "  ./run-tests.sh              # Run all tests"
        echo "  ./run-tests.sh analyze      # Run only analyze endpoint tests"
        echo "  ./run-tests.sh coverage     # Run with coverage"
        exit 1
        ;;
esac
