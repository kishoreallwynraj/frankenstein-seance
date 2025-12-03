#!/bin/bash

# Frankenstein's Séance - Frontend Build Script
# This script builds all microfrontends and the React shell application

set -e  # Exit on error

echo "========================================="
echo "Building Frankenstein's Séance Frontend"
echo "========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[BUILD]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if node_modules exist, if not install dependencies
check_and_install() {
    local dir=$1
    local name=$2
    
    if [ ! -d "$dir/node_modules" ]; then
        print_status "Installing dependencies for $name..."
        cd "$dir"
        npm install
        cd - > /dev/null
    fi
}

# Build a microfrontend
build_microfrontend() {
    local dir=$1
    local name=$2
    
    print_status "Building $name..."
    
    # Check and install dependencies if needed
    check_and_install "$dir" "$name"
    
    # Build the component
    cd "$dir"
    npm run build
    
    if [ $? -eq 0 ]; then
        print_success "$name built successfully"
    else
        print_error "Failed to build $name"
        exit 1
    fi
    
    cd - > /dev/null
    echo ""
}

# Clean previous builds
print_status "Cleaning previous builds..."
rm -rf frontend/header-vue/dist
rm -rf frontend/uploader-svelte/dist
rm -rf frontend/personas-angular/dist
rm -rf frontend/results-solid/dist
rm -rf frontend/shell-react/dist
print_success "Previous builds cleaned"
echo ""

# Build each microfrontend
build_microfrontend "frontend/header-vue" "Vue Header Component"
build_microfrontend "frontend/uploader-svelte" "Svelte Uploader Component"
build_microfrontend "frontend/personas-angular" "Angular Personas Component"
build_microfrontend "frontend/results-solid" "Solid.js Results Component"

# Copy microfrontend bundles to React shell public directory
print_status "Copying microfrontend bundles to React shell..."

# Create microfrontends directory in React shell public folder
mkdir -p frontend/shell-react/public/microfrontends

# Copy Vue header
cp -r frontend/header-vue/dist/* frontend/shell-react/public/microfrontends/
print_success "Vue header copied"

# Copy Svelte uploader
cp -r frontend/uploader-svelte/dist/* frontend/shell-react/public/microfrontends/
print_success "Svelte uploader copied"

# Copy Angular personas
cp -r frontend/personas-angular/dist/* frontend/shell-react/public/microfrontends/
print_success "Angular personas copied"

# Copy Solid.js results
cp -r frontend/results-solid/dist/* frontend/shell-react/public/microfrontends/
print_success "Solid.js results copied"

echo ""

# Build React shell
build_microfrontend "frontend/shell-react" "React Shell Application"

# Verify build output
print_status "Verifying build output..."

if [ -d "frontend/shell-react/dist" ]; then
    print_success "React shell dist directory exists"
    
    # Check for index.html
    if [ -f "frontend/shell-react/dist/index.html" ]; then
        print_success "index.html found"
    else
        print_error "index.html not found in dist"
        exit 1
    fi
    
    # Check for microfrontends
    if [ -d "frontend/shell-react/dist/microfrontends" ]; then
        print_success "Microfrontends directory found"
    else
        print_error "Microfrontends directory not found"
        exit 1
    fi
else
    print_error "React shell dist directory not found"
    exit 1
fi

echo ""
echo "========================================="
print_success "Frontend build completed successfully!"
echo "========================================="
echo ""
echo "Build output location: frontend/shell-react/dist"
echo ""
echo "Next steps:"
echo "  1. Deploy to S3: ./deploy-frontend.sh"
echo "  2. Or test locally: cd frontend/shell-react && npm run preview"
echo ""
