#!/bin/bash

# Simple script to serve the test files
echo "Starting HTTP server on port 8080..."
echo "Open one of these URLs in your browser:"
echo "  - http://localhost:8080/test.html (Web Component test)"
echo "  - http://localhost:8080/test-inline.html (Inline Vue test - works without server)"
echo "  - http://localhost:8080/test-simple.html (Debug test)"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Use Python's built-in HTTP server
python3 -m http.server 8080
