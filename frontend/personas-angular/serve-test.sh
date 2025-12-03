#!/bin/bash

# Build and serve the Angular Personas component for testing

echo "🔨 Building Angular Personas component..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    echo ""
    echo "📋 Copying test.html to dist folder..."
    cp test.html dist/
    echo ""
    echo "🚀 Starting preview server..."
    echo "📝 Open http://localhost:5174/test.html to test the component"
    echo ""
    npm run serve
else
    echo "❌ Build failed!"
    exit 1
fi
