#!/bin/bash

# Test script for Rust Analysis Service

echo "🦀 Testing Rust Analysis Service..."
echo ""

# Start the service in the background
echo "Starting service..."
cargo run &
SERVICE_PID=$!

# Wait for service to start
sleep 3

# Test health endpoint
echo "Testing health endpoint..."
curl -s http://localhost:8003/health | jq .
echo ""

# Test analyze endpoint with Rust code
echo "Testing analyze endpoint with Rust code..."
curl -s -X POST http://localhost:8003/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "code": "fn main() { let x = vec![1, 2, 3]; x.clone(); }",
    "language": "rust",
    "issues": []
  }' | jq .
echo ""

# Test analyze endpoint with unsafe code
echo "Testing analyze endpoint with unsafe code..."
curl -s -X POST http://localhost:8003/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "code": "unsafe fn dangerous() { let x = 5; }",
    "language": "rust",
    "issues": []
  }' | jq .
echo ""

# Test analyze endpoint with non-Rust code
echo "Testing analyze endpoint with non-Rust code..."
curl -s -X POST http://localhost:8003/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "code": "function hello() { console.log(\"world\"); }",
    "language": "javascript",
    "issues": [
      {
        "type": "memory_leak",
        "description": "Potential memory leak",
        "severity": "high",
        "lineNumber": 1
      }
    ]
  }' | jq .
echo ""

# Stop the service
echo "Stopping service..."
kill $SERVICE_PID

echo "✅ Tests complete!"
