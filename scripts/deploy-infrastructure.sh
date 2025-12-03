#!/bin/bash

# Frankenstein's Séance - Infrastructure Deployment Script
# This script automates the deployment of the complete AWS infrastructure

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}  Frankenstein's Séance - Infrastructure Deployment${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Function to print step headers
print_step() {
    echo ""
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

# Function to check command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Phase 1: Prerequisites Check
print_step "Phase 1: Checking Prerequisites"

echo "Checking required tools..."

# Check AWS CLI
if ! command_exists aws; then
    echo -e "${RED}❌ AWS CLI not found${NC}"
    echo "Install from: https://aws.amazon.com/cli/"
    exit 1
fi
echo -e "${GREEN}✅ AWS CLI installed: $(aws --version)${NC}"

# Check Node.js
if ! command_exists node; then
    echo -e "${RED}❌ Node.js not found${NC}"
    echo "Install from: https://nodejs.org/"
    exit 1
fi
echo -e "${GREEN}✅ Node.js installed: $(node --version)${NC}"

# Check npm
if ! command_exists npm; then
    echo -e "${RED}❌ npm not found${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm installed: $(npm --version)${NC}"

# Check Docker
if ! command_exists docker; then
    echo -e "${YELLOW}⚠️  Docker not found${NC}"
    echo "Docker is required for ECS services"
    echo "Install from: https://www.docker.com/get-started"
    read -p "Continue without Docker? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    if ! docker info >/dev/null 2>&1; then
        echo -e "${YELLOW}⚠️  Docker is installed but not running${NC}"
        echo "Please start Docker and try again"
        exit 1
    fi
    echo -e "${GREEN}✅ Docker installed and running${NC}"
fi

# Check AWS credentials
echo ""
echo "Checking AWS credentials..."
if ! aws sts get-caller-identity >/dev/null 2>&1; then
    echo -e "${RED}❌ AWS credentials not configured${NC}"
    echo "Run: aws configure"
    exit 1
fi

ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
REGION=$(aws configure get region || echo "us-east-1")
echo -e "${GREEN}✅ AWS credentials configured${NC}"
echo "   Account: $ACCOUNT_ID"
echo "   Region: $REGION"

# Check CDK CLI
echo ""
if ! command_exists cdk; then
    echo -e "${YELLOW}⚠️  AWS CDK CLI not found${NC}"
    read -p "Install AWS CDK CLI globally? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "Installing AWS CDK CLI..."
        npm install -g aws-cdk
        echo -e "${GREEN}✅ AWS CDK CLI installed${NC}"
    else
        echo -e "${RED}❌ AWS CDK CLI is required${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ AWS CDK CLI installed: $(cdk --version)${NC}"
fi

# Phase 2: Build Lambda Functions
print_step "Phase 2: Building Lambda Functions"

echo "Building Upload Handler..."
cd backend/upload-handler
npm install --silent
npm run build
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Upload Handler build failed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Upload Handler built${NC}"
cd ../..

echo "Building Orchestrator..."
cd backend/orchestrator
npm install --silent
npm run build
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Orchestrator build failed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Orchestrator built${NC}"
cd ../..

echo "Building History Handler..."
cd backend/history-handler
npm install --silent
npm run build
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ History Handler build failed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ History Handler built${NC}"
cd ../..

echo "Building Database Client..."
cd backend/database
npm install --silent
npm run build
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Database Client build failed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Database Client built${NC}"
cd ../..

# Phase 3: CDK Deployment
print_step "Phase 3: Deploying CDK Stack"

cd infrastructure

echo "Installing infrastructure dependencies..."
npm install --silent

echo "Building infrastructure code..."
npm run build

echo ""
echo "Checking if CDK is bootstrapped..."
if ! aws cloudformation describe-stacks --stack-name CDKToolkit >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  CDK not bootstrapped in this account/region${NC}"
    read -p "Bootstrap CDK now? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "Bootstrapping CDK..."
        cdk bootstrap
        echo -e "${GREEN}✅ CDK bootstrapped${NC}"
    else
        echo -e "${RED}❌ CDK bootstrap is required${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ CDK already bootstrapped${NC}"
fi

echo ""
echo "Reviewing deployment plan..."
echo -e "${YELLOW}This will create the following resources:${NC}"
echo "  • VPC with public/private subnets"
echo "  • NAT Gateway (~\$32/month)"
echo "  • RDS PostgreSQL t4g.micro (~\$12/month, free tier eligible)"
echo "  • 3 Lambda functions"
echo "  • 3 ECS Fargate services (~\$11/month)"
echo "  • API Gateway (REST + WebSocket)"
echo "  • S3 buckets (2)"
echo "  • CloudFront distribution"
echo "  • DynamoDB table"
echo "  • CloudWatch dashboard and alarms"
echo ""
echo -e "${YELLOW}Estimated monthly cost: ~\$66 (~\$54 with free tier)${NC}"
echo ""

read -p "Proceed with deployment? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled"
    exit 0
fi

echo ""
echo "Deploying CDK stack..."
echo -e "${YELLOW}This will take 15-25 minutes...${NC}"
echo ""

cdk deploy --require-approval never

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ CDK deployment failed${NC}"
    exit 1
fi

echo -e "${GREEN}✅ CDK stack deployed successfully${NC}"

# Phase 4: Save Outputs
print_step "Phase 4: Saving Stack Outputs"

echo "Retrieving stack outputs..."

# Save all outputs to file
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs' \
  --output table > ../stack-outputs.txt

echo -e "${GREEN}✅ Stack outputs saved to stack-outputs.txt${NC}"

# Extract key outputs
API_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' --output text)

WS_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebSocketURL`].OutputValue' --output text)

WEBSITE_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebsiteURL`].OutputValue' --output text)

DB_ENDPOINT=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DatabaseEndpoint`].OutputValue' --output text)

DASHBOARD_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' --output text)

# Save to .env file
cat > ../.env.deployment << EOF
# Frankenstein's Séance - Deployment Configuration
# Generated: $(date)

AWS_REGION=$REGION
AWS_ACCOUNT_ID=$ACCOUNT_ID

API_URL=$API_URL
WEBSOCKET_URL=$WS_URL
WEBSITE_URL=$WEBSITE_URL
DATABASE_ENDPOINT=$DB_ENDPOINT
DASHBOARD_URL=$DASHBOARD_URL
EOF

echo -e "${GREEN}✅ Environment variables saved to .env.deployment${NC}"

# Phase 5: Database Initialization
print_step "Phase 5: Initializing Database"

echo "Waiting for RDS to be available..."
echo -e "${YELLOW}This may take 5-10 minutes...${NC}"

# Wait for RDS to be available
MAX_ATTEMPTS=60
ATTEMPT=0
while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    DB_STATUS=$(aws rds describe-db-instances \
      --query 'DBInstances[?DBName==`frankenstein_seance`].DBInstanceStatus' \
      --output text)
    
    if [ "$DB_STATUS" = "available" ]; then
        echo -e "${GREEN}✅ RDS is available${NC}"
        break
    fi
    
    ATTEMPT=$((ATTEMPT + 1))
    echo "Waiting for RDS... ($ATTEMPT/$MAX_ATTEMPTS)"
    sleep 10
done

if [ $ATTEMPT -eq $MAX_ATTEMPTS ]; then
    echo -e "${RED}❌ RDS did not become available in time${NC}"
    echo "You can initialize the database later with: npm run init-db"
    exit 1
fi

echo ""
echo "Initializing database schema and seed data..."
npm run init-db

if [ $? -ne 0 ]; then
    echo -e "${YELLOW}⚠️  Database initialization failed${NC}"
    echo "You can try again later with: npm run init-db"
else
    echo -e "${GREEN}✅ Database initialized successfully${NC}"
fi

cd ..

# Phase 6: Deployment Summary
print_step "Deployment Complete! 🎉"

echo ""
echo -e "${GREEN}✅ Infrastructure deployed successfully${NC}"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Key URLs"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "API Gateway:      $API_URL"
echo "WebSocket:        $WS_URL"
echo "Website:          $WEBSITE_URL"
echo "CloudWatch:       $DASHBOARD_URL"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Next Steps"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "1. Test API endpoints:"
echo "   curl ${API_URL}samples | jq"
echo ""
echo "2. View CloudWatch Dashboard:"
echo "   open \"$DASHBOARD_URL\""
echo ""
echo "3. Check ECS services:"
echo "   aws ecs describe-clusters --clusters frankenstein-polyglot-services"
echo ""
echo "4. View all outputs:"
echo "   cat stack-outputs.txt"
echo ""
echo "5. Deploy frontend (Task 26):"
echo "   cd frontend/shell-react && npm run build"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Cost Monitoring"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Estimated monthly cost: ~\$66 (~\$54 with free tier)"
echo ""
echo "Most expensive resources:"
echo "  • NAT Gateway:    ~\$32/month"
echo "  • RDS t4g.micro:  ~\$12/month (free tier eligible)"
echo "  • ECS Fargate:    ~\$11/month"
echo ""
echo "To destroy stack and stop charges:"
echo "  cd infrastructure && cdk destroy"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo -e "${GREEN}Deployment complete! 🚀${NC}"
echo ""
