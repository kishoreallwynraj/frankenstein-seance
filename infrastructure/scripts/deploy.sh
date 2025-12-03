#!/bin/bash

# Deployment script for Frankenstein's Séance infrastructure
set -e

echo "🧟 Frankenstein's Séance - Infrastructure Deployment"
echo "=================================================="

# Check if AWS credentials are configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ Error: AWS credentials not configured"
    echo "Please configure AWS credentials using 'aws configure' or environment variables"
    exit 1
fi

# Get AWS account and region
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
REGION=${AWS_REGION:-us-east-1}

echo "📍 Deploying to account: $ACCOUNT_ID"
echo "📍 Region: $REGION"
echo ""

# Build TypeScript
echo "🔨 Building TypeScript..."
npm run build

# Bootstrap CDK (if not already done)
echo "🥾 Bootstrapping CDK (if needed)..."
cdk bootstrap aws://$ACCOUNT_ID/$REGION || true

# Synthesize CloudFormation template
echo "🔍 Synthesizing CloudFormation template..."
npm run synth

# Deploy stack
echo "🚀 Deploying stack..."
npm run deploy -- --require-approval never

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📝 Stack outputs:"
aws cloudformation describe-stacks \
    --stack-name FrankensteinSeanceStack \
    --query 'Stacks[0].Outputs' \
    --output table

echo ""
echo "🎉 Frankenstein's Séance is alive!"
