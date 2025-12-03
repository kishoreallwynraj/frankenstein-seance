#!/bin/bash

# Frankenstein's Séance - Frontend Deployment Script
# This script deploys the built frontend to S3 and invalidates CloudFront cache

set -e  # Exit on error

echo "========================================="
echo "Deploying Frankenstein's Séance Frontend"
echo "========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[DEPLOY]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    print_error "AWS CLI is not installed. Please install it first."
    echo "Visit: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
    exit 1
fi

# Check if AWS credentials are configured
if ! aws sts get-caller-identity &> /dev/null; then
    print_error "AWS credentials are not configured. Please run 'aws configure' first."
    exit 1
fi

print_success "AWS CLI is configured"
echo ""

# Get stack outputs
print_status "Retrieving CloudFormation stack outputs..."

STACK_NAME="FrankensteinSeanceStack"

# Get S3 bucket name
BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='WebsiteBucketName'].OutputValue" \
    --output text 2>/dev/null)

if [ -z "$BUCKET_NAME" ] || [ "$BUCKET_NAME" == "None" ]; then
    print_error "Could not retrieve S3 bucket name from CloudFormation stack"
    print_error "Make sure the stack '$STACK_NAME' is deployed"
    exit 1
fi

print_success "S3 Bucket: $BUCKET_NAME"

# Get CloudFront distribution ID
DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='DistributionId'].OutputValue" \
    --output text 2>/dev/null)

if [ -z "$DISTRIBUTION_ID" ] || [ "$DISTRIBUTION_ID" == "None" ]; then
    print_warning "Could not retrieve CloudFront distribution ID"
    print_warning "Cache invalidation will be skipped"
    SKIP_INVALIDATION=true
else
    print_success "CloudFront Distribution: $DISTRIBUTION_ID"
    SKIP_INVALIDATION=false
fi

echo ""

# Check if build exists
if [ ! -d "frontend/shell-react/dist" ]; then
    print_error "Build directory not found: frontend/shell-react/dist"
    print_error "Please run './build-frontend.sh' first"
    exit 1
fi

print_success "Build directory found"
echo ""

# Sync files to S3
print_status "Uploading files to S3..."
print_status "This may take a few minutes..."
echo ""

aws s3 sync frontend/shell-react/dist/ "s3://$BUCKET_NAME/" \
    --delete \
    --cache-control "public, max-age=31536000, immutable" \
    --exclude "index.html" \
    --exclude "*.html"

# Upload HTML files with no-cache
aws s3 sync frontend/shell-react/dist/ "s3://$BUCKET_NAME/" \
    --cache-control "no-cache, no-store, must-revalidate" \
    --exclude "*" \
    --include "*.html"

if [ $? -eq 0 ]; then
    print_success "Files uploaded to S3 successfully"
else
    print_error "Failed to upload files to S3"
    exit 1
fi

echo ""

# Invalidate CloudFront cache
if [ "$SKIP_INVALIDATION" = false ]; then
    print_status "Invalidating CloudFront cache..."
    
    INVALIDATION_ID=$(aws cloudfront create-invalidation \
        --distribution-id "$DISTRIBUTION_ID" \
        --paths "/*" \
        --query 'Invalidation.Id' \
        --output text)
    
    if [ $? -eq 0 ]; then
        print_success "CloudFront invalidation created: $INVALIDATION_ID"
        print_status "Waiting for invalidation to complete..."
        
        aws cloudfront wait invalidation-completed \
            --distribution-id "$DISTRIBUTION_ID" \
            --id "$INVALIDATION_ID" &
        
        WAIT_PID=$!
        
        # Show progress while waiting
        while kill -0 $WAIT_PID 2>/dev/null; do
            echo -n "."
            sleep 2
        done
        
        wait $WAIT_PID
        WAIT_STATUS=$?
        
        echo ""
        
        if [ $WAIT_STATUS -eq 0 ]; then
            print_success "CloudFront cache invalidated successfully"
        else
            print_warning "CloudFront invalidation may still be in progress"
            print_warning "Check status with: aws cloudfront get-invalidation --distribution-id $DISTRIBUTION_ID --id $INVALIDATION_ID"
        fi
    else
        print_error "Failed to create CloudFront invalidation"
        exit 1
    fi
else
    print_warning "Skipping CloudFront cache invalidation"
fi

echo ""

# Get website URL
WEBSITE_URL=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" \
    --output text 2>/dev/null)

echo "========================================="
print_success "Frontend deployed successfully!"
echo "========================================="
echo ""

if [ ! -z "$WEBSITE_URL" ] && [ "$WEBSITE_URL" != "None" ]; then
    echo "Website URL: $WEBSITE_URL"
else
    echo "Website URL: https://$(aws cloudfront get-distribution --id $DISTRIBUTION_ID --query 'Distribution.DomainName' --output text 2>/dev/null)"
fi

echo ""
echo "Deployment Details:"
echo "  - S3 Bucket: $BUCKET_NAME"
echo "  - CloudFront Distribution: $DISTRIBUTION_ID"
echo "  - Files Uploaded: $(find frontend/shell-react/dist -type f | wc -l)"
echo ""
echo "Note: It may take a few minutes for changes to propagate globally"
echo ""
