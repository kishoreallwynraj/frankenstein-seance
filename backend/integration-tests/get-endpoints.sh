#!/bin/bash

# Script to retrieve all deployed endpoint URLs from AWS
# This will query your CDK stack and generate the .env file

set -e

echo "========================================="
echo "Frankenstein's Séance - Get Endpoints"
echo "========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
STACK_NAME=${1:-FrankensteinStack}
REGION=${2:-us-east-1}

echo -e "${BLUE}Stack Name:${NC} $STACK_NAME"
echo -e "${BLUE}Region:${NC} $REGION"
echo ""

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo -e "${RED}Error: AWS CLI is not installed${NC}"
    echo "Install it from: https://aws.amazon.com/cli/"
    exit 1
fi

# Check AWS credentials
echo "Checking AWS credentials..."
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}Error: AWS credentials not configured${NC}"
    echo "Run: aws configure"
    exit 1
fi
echo -e "${GREEN}✓ AWS credentials valid${NC}"
echo ""

# Function to get stack output
get_output() {
    local output_key=$1
    aws cloudformation describe-stacks \
        --stack-name "$STACK_NAME" \
        --region "$REGION" \
        --query "Stacks[0].Outputs[?OutputKey=='$output_key'].OutputValue" \
        --output text 2>/dev/null || echo ""
}

# Function to get RDS endpoint from Secrets Manager
get_rds_info() {
    local secret_name="FrankensteinDBSecret"
    
    # Try to get secret
    local secret_arn=$(aws secretsmanager list-secrets \
        --region "$REGION" \
        --query "SecretList[?contains(Name, '$secret_name')].ARN" \
        --output text 2>/dev/null | head -1)
    
    if [ -z "$secret_arn" ]; then
        echo ""
        return
    fi
    
    aws secretsmanager get-secret-value \
        --secret-id "$secret_arn" \
        --region "$REGION" \
        --query SecretString \
        --output text 2>/dev/null || echo ""
}

# Function to get ALB DNS from ECS service
get_alb_endpoint() {
    # Find the load balancer for ECS services
    local alb_arn=$(aws elbv2 describe-load-balancers \
        --region "$REGION" \
        --query "LoadBalancers[?contains(LoadBalancerName, 'Frankenstein') || contains(LoadBalancerName, 'Polyglot')].DNSName" \
        --output text 2>/dev/null | head -1)
    
    echo "$alb_arn"
}

echo "Retrieving endpoints from AWS..."
echo ""

# Get API Gateway URLs
echo -e "${YELLOW}[1/6]${NC} Getting API Gateway REST endpoint..."
API_URL=$(get_output "ApiUrl" || get_output "RestApiUrl" || get_output "ApiGatewayUrl")
if [ -z "$API_URL" ]; then
    # Try to find API Gateway by name
    API_ID=$(aws apigateway get-rest-apis \
        --region "$REGION" \
        --query "items[?contains(name, 'Frankenstein')].id" \
        --output text 2>/dev/null | head -1)
    
    if [ -n "$API_ID" ]; then
        API_URL="https://${API_ID}.execute-api.${REGION}.amazonaws.com/prod"
    fi
fi

if [ -n "$API_URL" ]; then
    echo -e "${GREEN}✓ Found:${NC} $API_URL"
else
    echo -e "${RED}✗ Not found${NC}"
fi

echo -e "${YELLOW}[2/6]${NC} Getting WebSocket endpoint..."
WS_URL=$(get_output "WebSocketUrl" || get_output "WebSocketApiUrl")
if [ -z "$WS_URL" ]; then
    # Try to find WebSocket API
    WS_ID=$(aws apigatewayv2 get-apis \
        --region "$REGION" \
        --query "Items[?contains(Name, 'Frankenstein') && ProtocolType=='WEBSOCKET'].ApiId" \
        --output text 2>/dev/null | head -1)
    
    if [ -n "$WS_ID" ]; then
        WS_URL="wss://${WS_ID}.execute-api.${REGION}.amazonaws.com/prod"
    fi
fi

if [ -n "$WS_URL" ]; then
    echo -e "${GREEN}✓ Found:${NC} $WS_URL"
else
    echo -e "${RED}✗ Not found${NC}"
fi

# Get Database info
echo -e "${YELLOW}[3/6]${NC} Getting RDS database endpoint..."
RDS_SECRET=$(get_rds_info)
if [ -n "$RDS_SECRET" ]; then
    DB_HOST=$(echo "$RDS_SECRET" | jq -r '.host // .endpoint // empty' 2>/dev/null)
    DB_PORT=$(echo "$RDS_SECRET" | jq -r '.port // "5432"' 2>/dev/null)
    DB_NAME=$(echo "$RDS_SECRET" | jq -r '.dbname // .database // "frankenstein_seance"' 2>/dev/null)
    DB_USER=$(echo "$RDS_SECRET" | jq -r '.username // "admin"' 2>/dev/null)
    DB_PASSWORD=$(echo "$RDS_SECRET" | jq -r '.password // empty' 2>/dev/null)
    
    if [ -n "$DB_HOST" ]; then
        echo -e "${GREEN}✓ Found:${NC} $DB_HOST"
    else
        echo -e "${RED}✗ Not found in Secrets Manager${NC}"
    fi
else
    # Try to find RDS instance directly
    DB_HOST=$(aws rds describe-db-instances \
        --region "$REGION" \
        --query "DBInstances[?contains(DBInstanceIdentifier, 'frankenstein')].Endpoint.Address" \
        --output text 2>/dev/null | head -1)
    
    if [ -n "$DB_HOST" ]; then
        echo -e "${GREEN}✓ Found:${NC} $DB_HOST"
        DB_PORT="5432"
        DB_NAME="frankenstein_seance"
        DB_USER="admin"
        DB_PASSWORD="<retrieve-from-secrets-manager>"
    else
        echo -e "${RED}✗ Not found${NC}"
    fi
fi

# Get ALB endpoint for polyglot services
echo -e "${YELLOW}[4/6]${NC} Getting Application Load Balancer endpoint..."
ALB_DNS=$(get_alb_endpoint)
if [ -n "$ALB_DNS" ]; then
    echo -e "${GREEN}✓ Found:${NC} $ALB_DNS"
    PYTHON_URL="http://${ALB_DNS}:8001"
    NODEJS_URL="http://${ALB_DNS}:8002"
    RUST_URL="http://${ALB_DNS}:8003"
else
    echo -e "${RED}✗ Not found${NC}"
    echo -e "${YELLOW}  Note: Polyglot services may be in private subnet${NC}"
fi

# Get S3 bucket
echo -e "${YELLOW}[5/6]${NC} Getting S3 bucket..."
S3_BUCKET=$(aws s3api list-buckets \
    --query "Buckets[?contains(Name, 'frankenstein')].Name" \
    --output text 2>/dev/null | head -1)

if [ -n "$S3_BUCKET" ]; then
    echo -e "${GREEN}✓ Found:${NC} $S3_BUCKET"
else
    echo -e "${RED}✗ Not found${NC}"
fi

# Get Bedrock model info
echo -e "${YELLOW}[6/6]${NC} Checking Bedrock access..."
if aws bedrock list-foundation-models --region "$REGION" &> /dev/null; then
    echo -e "${GREEN}✓ Bedrock accessible${NC}"
    BEDROCK_MODEL="anthropic.claude-3-sonnet-20240229-v1:0"
else
    echo -e "${RED}✗ Bedrock not accessible${NC}"
    BEDROCK_MODEL="anthropic.claude-3-sonnet-20240229-v1:0"
fi

echo ""
echo "========================================="
echo "Summary"
echo "========================================="
echo ""

# Count found endpoints
FOUND=0
TOTAL=6

[ -n "$API_URL" ] && ((FOUND++))
[ -n "$WS_URL" ] && ((FOUND++))
[ -n "$DB_HOST" ] && ((FOUND++))
[ -n "$ALB_DNS" ] && ((FOUND++))
[ -n "$S3_BUCKET" ] && ((FOUND++))
((FOUND++)) # Bedrock is always available if AWS creds work

echo -e "Found ${GREEN}$FOUND${NC} out of ${TOTAL} endpoints"
echo ""

# Generate .env file
ENV_FILE=".env"

if [ -f "$ENV_FILE" ]; then
    echo -e "${YELLOW}Warning: $ENV_FILE already exists${NC}"
    read -p "Overwrite? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Aborted. Endpoints printed below for manual configuration."
        ENV_FILE="/dev/null"
    else
        # Backup existing file
        cp "$ENV_FILE" "${ENV_FILE}.backup"
        echo -e "${GREEN}✓ Backed up to ${ENV_FILE}.backup${NC}"
    fi
fi

if [ "$ENV_FILE" != "/dev/null" ]; then
    echo "Generating $ENV_FILE..."
    
    cat > "$ENV_FILE" << EOF
# Backend Integration Tests Configuration
# Auto-generated on $(date)
# Stack: $STACK_NAME
# Region: $REGION

# API Gateway Configuration
API_GATEWAY_URL=${API_URL:-https://your-api-id.execute-api.us-east-1.amazonaws.com/prod}
WEBSOCKET_URL=${WS_URL:-wss://your-websocket-id.execute-api.us-east-1.amazonaws.com/prod}

# Database Configuration
DB_HOST=${DB_HOST:-your-rds-endpoint.us-east-1.rds.amazonaws.com}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-frankenstein_seance}
DB_USER=${DB_USER:-admin}
DB_PASSWORD=${DB_PASSWORD:-your-secure-password}

# Polyglot Services Configuration
PYTHON_SERVICE_URL=${PYTHON_URL:-http://your-alb-endpoint.us-east-1.elb.amazonaws.com:8001}
NODEJS_SERVICE_URL=${NODEJS_URL:-http://your-alb-endpoint.us-east-1.elb.amazonaws.com:8002}
RUST_SERVICE_URL=${RUST_URL:-http://your-alb-endpoint.us-east-1.elb.amazonaws.com:8003}

# AWS Bedrock Configuration
AWS_REGION=${REGION}
BEDROCK_MODEL_ID=${BEDROCK_MODEL}

# S3 Configuration
S3_BUCKET=${S3_BUCKET:-your-bucket-name}

# Test Configuration
TEST_TIMEOUT=30000
TEST_VERBOSE=true
EOF

    echo -e "${GREEN}✓ Generated $ENV_FILE${NC}"
    echo ""
fi

# Print configuration
echo "========================================="
echo "Configuration"
echo "========================================="
echo ""
echo -e "${BLUE}API Gateway:${NC}"
echo "  REST API: ${API_URL:-NOT FOUND}"
echo "  WebSocket: ${WS_URL:-NOT FOUND}"
echo ""
echo -e "${BLUE}Database:${NC}"
echo "  Host: ${DB_HOST:-NOT FOUND}"
echo "  Port: ${DB_PORT:-5432}"
echo "  Database: ${DB_NAME:-frankenstein_seance}"
echo "  User: ${DB_USER:-admin}"
echo "  Password: ${DB_PASSWORD:+****** (found)}${DB_PASSWORD:-NOT FOUND}"
echo ""
echo -e "${BLUE}Polyglot Services:${NC}"
echo "  Python: ${PYTHON_URL:-NOT FOUND}"
echo "  Node.js: ${NODEJS_URL:-NOT FOUND}"
echo "  Rust: ${RUST_URL:-NOT FOUND}"
echo ""
echo -e "${BLUE}AWS Services:${NC}"
echo "  Region: $REGION"
echo "  Bedrock Model: $BEDROCK_MODEL"
echo "  S3 Bucket: ${S3_BUCKET:-NOT FOUND}"
echo ""

# Warnings
if [ -z "$API_URL" ] || [ -z "$WS_URL" ] || [ -z "$DB_HOST" ]; then
    echo -e "${YELLOW}⚠ Warning: Some endpoints were not found${NC}"
    echo "This may be because:"
    echo "  1. Stack is not deployed yet"
    echo "  2. Stack name is different (current: $STACK_NAME)"
    echo "  3. Resources are in a different region"
    echo ""
    echo "To specify a different stack:"
    echo "  ./get-endpoints.sh YourStackName us-west-2"
    echo ""
fi

if [ -z "$ALB_DNS" ]; then
    echo -e "${YELLOW}⚠ Note: Polyglot services not found${NC}"
    echo "If services are in a private subnet, you may need to:"
    echo "  1. Run tests from within the VPC (e.g., EC2 instance)"
    echo "  2. Set up VPN or bastion host"
    echo "  3. Use AWS Systems Manager Session Manager"
    echo ""
fi

if [ "$DB_PASSWORD" = "<retrieve-from-secrets-manager>" ]; then
    echo -e "${YELLOW}⚠ Database password not retrieved${NC}"
    echo "Get it from AWS Secrets Manager:"
    echo "  aws secretsmanager get-secret-value --secret-id FrankensteinDBSecret --region $REGION"
    echo ""
fi

echo "========================================="
echo "Next Steps"
echo "========================================="
echo ""
echo "1. Review the generated .env file"
echo "2. Update any missing values manually"
echo "3. Run connectivity test:"
echo "   ./test-connectivity.sh"
echo ""
echo "4. Run integration tests:"
echo "   ./run-tests.sh"
echo ""
