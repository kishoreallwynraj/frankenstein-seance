#!/bin/bash

# Complete deployment script for frontend with backend integration
# This script:
# 1. Fetches CDK outputs for API endpoints
# 2. Configures frontend environment variables
# 3. Builds frontend with production settings
# 4. Deploys to S3 and invalidates CloudFront cache

set -e

STACK_NAME="FrankensteinSeanceStack"
FRONTEND_DIR="frontend/shell-react"

echo "========================================="
echo "Frontend Deployment with Backend Integration"
echo "========================================="
echo ""

# Step 1: Check if stack exists
echo "Step 1: Checking if infrastructure stack exists..."
if ! aws cloudformation describe-stacks --stack-name "$STACK_NAME" &> /dev/null; then
    echo "❌ Error: Stack $STACK_NAME not found."
    echo "Please deploy the infrastructure first using:"
    echo "  cd infrastructure && npm run deploy"
    exit 1
fi
echo "✅ Stack found"
echo ""

# Step 2: Fetch CDK outputs
echo "Step 2: Fetching API endpoints from CDK outputs..."

API_URL=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' \
    --output text)

WS_URL=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query 'Stacks[0].Outputs[?OutputKey==`WebSocketURL`].OutputValue' \
    --output text)

BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query 'Stacks[0].Outputs[?OutputKey==`WebsiteBucketName`].OutputValue' \
    --output text)

DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query 'Stacks[0].Outputs[?OutputKey==`DistributionId`].OutputValue' \
    --output text)

WEBSITE_URL=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query 'Stacks[0].Outputs[?OutputKey==`WebsiteURL`].OutputValue' \
    --output text)

if [ -z "$API_URL" ] || [ -z "$WS_URL" ] || [ -z "$BUCKET_NAME" ] || [ -z "$DISTRIBUTION_ID" ]; then
    echo "❌ Error: Could not retrieve all required outputs from stack"
    echo "API_URL: $API_URL"
    echo "WS_URL: $WS_URL"
    echo "BUCKET_NAME: $BUCKET_NAME"
    echo "DISTRIBUTION_ID: $DISTRIBUTION_ID"
    exit 1
fi

# Remove trailing slash from API_URL
API_URL=${API_URL%/}

# Convert WebSocket URL from https to wss
WS_URL=${WS_URL/https:/wss:}

echo "✅ Retrieved endpoints:"
echo "   API URL: $API_URL"
echo "   WebSocket URL: $WS_URL"
echo "   S3 Bucket: $BUCKET_NAME"
echo "   CloudFront Distribution: $DISTRIBUTION_ID"
echo "   Website URL: $WEBSITE_URL"
echo ""

# Step 3: Configure environment variables
echo "Step 3: Configuring frontend environment variables..."

cat > "$FRONTEND_DIR/.env.production" << EOF
# Production API Configuration
# Auto-generated on $(date)
VITE_API_URL=$API_URL
VITE_WS_URL=$WS_URL
EOF

echo "✅ Created $FRONTEND_DIR/.env.production"
echo ""

# Step 4: Install dependencies if needed
echo "Step 4: Checking frontend dependencies..."
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo "Installing dependencies..."
    cd "$FRONTEND_DIR"
    npm install
    cd ../..
    echo "✅ Dependencies installed"
else
    echo "✅ Dependencies already installed"
fi
echo ""

# Step 5: Build web components
echo "Step 5: Building web components..."
./frontend/shell-react/build-with-components.sh
echo "✅ Web components built"
echo ""

# Step 6: Build frontend
echo "Step 6: Building frontend for production..."
cd "$FRONTEND_DIR"
npm run build
cd ../..
echo "✅ Frontend built"
echo ""

# Step 7: Deploy to S3
echo "Step 7: Deploying to S3..."
aws s3 sync "$FRONTEND_DIR/dist" "s3://$BUCKET_NAME" \
    --delete \
    --cache-control "public, max-age=31536000, immutable" \
    --exclude "index.html" \
    --exclude "*.map"

# Upload index.html with no-cache
aws s3 cp "$FRONTEND_DIR/dist/index.html" "s3://$BUCKET_NAME/index.html" \
    --cache-control "no-cache, no-store, must-revalidate" \
    --content-type "text/html"

echo "✅ Deployed to S3"
echo ""

# Step 8: Invalidate CloudFront cache
echo "Step 8: Invalidating CloudFront cache..."
INVALIDATION_ID=$(aws cloudfront create-invalidation \
    --distribution-id "$DISTRIBUTION_ID" \
    --paths "/*" \
    --query 'Invalidation.Id' \
    --output text)

echo "✅ CloudFront invalidation created: $INVALIDATION_ID"
echo ""

# Step 9: Wait for invalidation (optional)
echo "Step 9: Waiting for CloudFront invalidation to complete..."
echo "(This may take a few minutes. You can press Ctrl+C to skip waiting.)"
aws cloudfront wait invalidation-completed \
    --distribution-id "$DISTRIBUTION_ID" \
    --id "$INVALIDATION_ID" 2>/dev/null || echo "⚠️  Skipped waiting for invalidation"
echo ""

echo "========================================="
echo "✅ Deployment Complete!"
echo "========================================="
echo ""
echo "Your application is now live at:"
echo "  $WEBSITE_URL"
echo ""
echo "API Configuration:"
echo "  API URL: $API_URL"
echo "  WebSocket URL: $WS_URL"
echo ""
echo "Next steps:"
echo "  1. Open the website URL in your browser"
echo "  2. Upload a code file or select a sample"
echo "  3. Watch the real-time analysis with persona responses"
echo ""
