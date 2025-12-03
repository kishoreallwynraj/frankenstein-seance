#!/bin/bash

# Simple test server for the Svelte uploader component
echo "Starting test server on http://localhost:3001"
echo "Open http://localhost:3001/test.html in your browser"
echo ""
echo "Press Ctrl+C to stop"

npx http-server -p 3001 -c-1
