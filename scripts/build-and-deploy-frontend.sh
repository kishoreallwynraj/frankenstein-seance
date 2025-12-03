#!/bin/bash

# Frankenstein's Séance - Build and Deploy Frontend
# This script builds all microfrontends and deploys to AWS

set -e  # Exit on error

echo "========================================="
echo "Build and Deploy Frontend Pipeline"
echo "========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[PIPELINE]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

# Step 1: Build frontend
print_status "Step 1/2: Building frontend..."
echo ""

./build-frontend.sh

if [ $? -ne 0 ]; then
    echo ""
    echo "Build failed. Deployment aborted."
    exit 1
fi

echo ""
print_success "Build completed"
echo ""

# Step 2: Deploy to AWS
print_status "Step 2/2: Deploying to AWS..."
echo ""

./deploy-frontend.sh

if [ $? -ne 0 ]; then
    echo ""
    echo "Deployment failed."
    exit 1
fi

echo ""
print_success "Pipeline completed successfully!"
echo ""
