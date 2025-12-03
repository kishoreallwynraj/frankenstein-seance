#!/bin/bash

# Quick connectivity test - faster version for testing public endpoints only
# Use this when polyglot services are not accessible

set -e

echo "========================================="
echo "Quick Connectivity Test"
echo "========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Load environment
if [ ! -f .env ]; then
    echo -e "${RED}Error: .env file not found${NC}"
    exit 1
fi

export $(cat .env | grep -v '^#' | grep -v '^$' | xargs)

echo "Testing public endpoints only..."
echo ""

# Test API Gateway
echo -n "API Gateway (/samples)... "
RESPONSE=$(timeout 10 curl -s -o /dev/null -w "%{http_code}" --connect-timeout 5 "$API_GATEWAY_URL/samples" 2>/dev/null || echo "000")
if [ "$RESPONSE" = "200" ]; then
    echo -e "${GREEN}✓ OK${NC}"
elif [ "$RESPONSE" = "502" ] || [ "$RESPONSE" = "503" ]; then
    echo -e "${YELLOW}⚠ API responding but backend may have issues (HTTP $RESPONSE)${NC}"
else
    echo -e "${RED}✗ FAIL (HTTP $RESPONSE)${NC}"
fi

# Test database (if psql available)
if command -v psql &> /dev/null; then
    echo -n "Database connection... "
    if timeout 10 PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1" &> /dev/null; then
        echo -e "${GREEN}✓ OK${NC}"
    else
        echo -e "${RED}✗ FAIL${NC}"
    fi
else
    echo "Database... ${YELLOW}SKIP${NC} (psql not installed)"
fi

# Test Bedrock
echo -n "AWS Bedrock... "
if aws bedrock list-foundation-models --region "$AWS_REGION" --max-results 1 &> /dev/null; then
    echo -e "${GREEN}✓ OK${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
fi

echo ""
echo "========================================="
echo "Summary"
echo "========================================="
echo ""
echo "✅ You can run these test suites:"
echo "   - analyze (API Gateway tests)"
echo "   - samples (API Gateway tests)"  
echo "   - upload (API Gateway tests)"
echo "   - history (API Gateway tests)"
echo "   - websocket (WebSocket tests)"
echo "   - database (if connection works)"
echo "   - bedrock (AWS Bedrock tests)"
echo ""
echo "⚠️  Polyglot services tests will be skipped (not accessible)"
echo ""
echo "Run tests with: ./run-tests.sh"
echo ""
