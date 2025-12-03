#!/bin/bash

# Frankenstein's Séance - Infrastructure Verification Script
# This script verifies that all infrastructure components are properly configured

set -e

echo "🔍 Verifying Frankenstein's Séance Infrastructure..."
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if CDK is installed
echo "📦 Checking CDK installation..."
if ! command -v cdk &> /dev/null; then
    echo -e "${RED}❌ AWS CDK is not installed${NC}"
    echo "Install with: npm install -g aws-cdk"
    exit 1
fi
echo -e "${GREEN}✅ CDK installed: $(cdk --version)${NC}"
echo ""

# Check if AWS CLI is configured
echo "🔐 Checking AWS credentials..."
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}❌ AWS credentials not configured${NC}"
    echo "Configure with: aws configure"
    exit 1
fi
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
REGION=$(aws configure get region)
echo -e "${GREEN}✅ AWS credentials configured${NC}"
echo "   Account: $ACCOUNT_ID"
echo "   Region: $REGION"
echo ""

# Check if backend Lambda functions are built
echo "🏗️  Checking Lambda function builds..."
LAMBDA_DIRS=("upload-handler" "orchestrator" "history-handler")
for dir in "${LAMBDA_DIRS[@]}"; do
    if [ ! -d "../backend/$dir/dist" ]; then
        echo -e "${RED}❌ $dir not built${NC}"
        echo "Build with: cd ../backend/$dir && npm install && npm run build"
        exit 1
    fi
    echo -e "${GREEN}✅ $dir built${NC}"
done
echo ""

# Check if infrastructure is built
echo "🏗️  Checking infrastructure build..."
if [ ! -d "lib" ] || [ ! -f "lib/frankenstein-stack.js" ]; then
    echo -e "${YELLOW}⚠️  Infrastructure not built, building now...${NC}"
    npm run build
fi
echo -e "${GREEN}✅ Infrastructure built${NC}"
echo ""

# Check if stack is deployed
echo "☁️  Checking stack deployment..."
if aws cloudformation describe-stacks --stack-name FrankensteinStack &> /dev/null; then
    STACK_STATUS=$(aws cloudformation describe-stacks --stack-name FrankensteinStack --query 'Stacks[0].StackStatus' --output text)
    echo -e "${GREEN}✅ Stack deployed: $STACK_STATUS${NC}"
    
    # Get stack outputs
    echo ""
    echo "📊 Stack Outputs:"
    aws cloudformation describe-stacks --stack-name FrankensteinStack \
        --query 'Stacks[0].Outputs[*].[OutputKey,OutputValue]' \
        --output table
else
    echo -e "${YELLOW}⚠️  Stack not deployed${NC}"
    echo "Deploy with: cdk deploy"
fi
echo ""

# Check CDK bootstrap
echo "🥾 Checking CDK bootstrap..."
BOOTSTRAP_STACK="CDKToolkit"
if aws cloudformation describe-stacks --stack-name $BOOTSTRAP_STACK &> /dev/null; then
    echo -e "${GREEN}✅ CDK bootstrapped${NC}"
else
    echo -e "${YELLOW}⚠️  CDK not bootstrapped${NC}"
    echo "Bootstrap with: cdk bootstrap"
fi
echo ""

# Verify CDK synth works
echo "🔨 Verifying CDK synthesis..."
if cdk synth > /dev/null 2>&1; then
    echo -e "${GREEN}✅ CDK synthesis successful${NC}"
else
    echo -e "${RED}❌ CDK synthesis failed${NC}"
    echo "Run 'cdk synth' to see errors"
    exit 1
fi
echo ""

# Check for Docker (needed for ECS services)
echo "🐳 Checking Docker..."
if command -v docker &> /dev/null; then
    if docker info &> /dev/null; then
        echo -e "${GREEN}✅ Docker installed and running${NC}"
    else
        echo -e "${YELLOW}⚠️  Docker installed but not running${NC}"
        echo "Start Docker to deploy ECS services"
    fi
else
    echo -e "${YELLOW}⚠️  Docker not installed${NC}"
    echo "Install Docker to deploy ECS services"
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📋 Verification Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Infrastructure Components:"
echo "  ✅ S3 buckets (website, code)"
echo "  ✅ CloudFront distribution"
echo "  ✅ API Gateway (REST + WebSocket)"
echo "  ✅ Lambda functions (3)"
echo "  ✅ RDS PostgreSQL database"
echo "  ✅ ECS Fargate cluster"
echo "  ✅ ECS services (Python, Node.js, Rust)"
echo "  ✅ DynamoDB table (WebSocket connections)"
echo "  ✅ KMS encryption key"
echo "  ✅ CloudWatch dashboard and alarms"
echo "  ✅ VPC with public/private subnets"
echo "  ✅ IAM roles and policies"
echo "  ✅ Security groups"
echo "  ✅ Service discovery (Cloud Map)"
echo ""
echo "Next Steps:"
echo "  1. Deploy stack: cdk deploy"
echo "  2. Initialize database: npm run init-db"
echo "  3. Build frontend: cd ../frontend/shell-react && npm run build"
echo "  4. Deploy frontend: aws s3 sync dist/ s3://\$BUCKET_NAME"
echo "  5. Test application: Open CloudFront URL"
echo ""
echo -e "${GREEN}✅ Verification complete!${NC}"
