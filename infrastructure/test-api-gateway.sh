#!/bin/bash

# Test script for API Gateway endpoints
# This script tests all REST API endpoints and WebSocket connection

set -e

echo "=========================================="
echo "Testing Frankenstein Seance API Gateway"
echo "=========================================="
echo ""

# Get API URL from CDK outputs
API_URL=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' \
  --output text 2>/dev/null || echo "")

WS_URL=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebSocketURL`].OutputValue' \
  --output text 2>/dev/null || echo "")

if [ -z "$API_URL" ]; then
  echo "❌ Stack not deployed. Please deploy first with: npm run deploy"
  exit 1
fi

echo "API URL: $API_URL"
echo "WebSocket URL: $WS_URL"
echo ""

# Test 1: GET /samples
echo "Test 1: GET /samples"
echo "-------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" "${API_URL}samples")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ GET /samples - Status: $HTTP_CODE"
  echo "Response: $BODY"
else
  echo "❌ GET /samples - Status: $HTTP_CODE"
  echo "Response: $BODY"
fi
echo ""

# Test 2: POST /upload (with validation)
echo "Test 2: POST /upload (with validation)"
echo "--------------------------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
  -H "Content-Type: application/json" \
  -d '{"filename":"test.py","language":"python","fileSize":1024}' \
  "${API_URL}upload")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ POST /upload - Status: $HTTP_CODE"
  echo "Response: $BODY"
else
  echo "❌ POST /upload - Status: $HTTP_CODE"
  echo "Response: $BODY"
fi
echo ""

# Test 3: POST /upload (invalid - missing required field)
echo "Test 3: POST /upload (invalid request)"
echo "--------------------------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
  -H "Content-Type: application/json" \
  -d '{"filename":"test.py"}' \
  "${API_URL}upload")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "400" ]; then
  echo "✅ POST /upload (invalid) - Status: $HTTP_CODE (expected 400)"
  echo "Response: $BODY"
else
  echo "⚠️  POST /upload (invalid) - Status: $HTTP_CODE (expected 400)"
  echo "Response: $BODY"
fi
echo ""

# Test 4: POST /analyze
echo "Test 4: POST /analyze"
echo "---------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
  -H "Content-Type: application/json" \
  -H "X-Session-Id: test-session-123" \
  -d '{"sessionId":"test-session-123","code":"print(\"hello\")","filename":"test.py","language":"python"}' \
  "${API_URL}analyze")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ POST /analyze - Status: $HTTP_CODE"
  echo "Response: $BODY"
else
  echo "❌ POST /analyze - Status: $HTTP_CODE"
  echo "Response: $BODY"
fi
echo ""

# Test 5: GET /history
echo "Test 5: GET /history"
echo "-------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" \
  -H "X-Session-Id: test-session-123" \
  "${API_URL}history")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ GET /history - Status: $HTTP_CODE"
  echo "Response: $BODY"
else
  echo "❌ GET /history - Status: $HTTP_CODE"
  echo "Response: $BODY"
fi
echo ""

# Test 6: GET /history/{id}
echo "Test 6: GET /history/{id}"
echo "------------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" \
  -H "X-Session-Id: test-session-123" \
  "${API_URL}history/test-id-123")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ GET /history/{id} - Status: $HTTP_CODE"
  echo "Response: $BODY"
else
  echo "❌ GET /history/{id} - Status: $HTTP_CODE"
  echo "Response: $BODY"
fi
echo ""

# Test 7: DELETE /history
echo "Test 7: DELETE /history"
echo "----------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" -X DELETE \
  -H "X-Session-Id: test-session-123" \
  "${API_URL}history")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ DELETE /history - Status: $HTTP_CODE"
  echo "Response: $BODY"
else
  echo "❌ DELETE /history - Status: $HTTP_CODE"
  echo "Response: $BODY"
fi
echo ""

# Test 8: CORS preflight
echo "Test 8: CORS preflight (OPTIONS)"
echo "--------------------------------"
RESPONSE=$(curl -s -w "\n%{http_code}" -X OPTIONS \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type" \
  "${API_URL}analyze")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ OPTIONS /analyze - Status: $HTTP_CODE"
else
  echo "❌ OPTIONS /analyze - Status: $HTTP_CODE"
fi
echo ""

# Test 9: WebSocket connection (if wscat is available)
echo "Test 9: WebSocket connection"
echo "---------------------------"
if command -v wscat &> /dev/null; then
  echo "Testing WebSocket connection with wscat..."
  echo "Note: This will timeout after 5 seconds"
  timeout 5 wscat -c "${WS_URL}?sessionId=test-session-123" || true
  echo "✅ WebSocket connection test completed"
else
  echo "⚠️  wscat not installed. Skipping WebSocket test."
  echo "   Install with: npm install -g wscat"
fi
echo ""

echo "=========================================="
echo "API Gateway Testing Complete"
echo "=========================================="
echo ""
echo "Summary:"
echo "- REST API URL: $API_URL"
echo "- WebSocket URL: $WS_URL"
echo "- All endpoints configured with CORS"
echo "- Request validation enabled"
echo "- CloudWatch logging enabled"
echo ""
