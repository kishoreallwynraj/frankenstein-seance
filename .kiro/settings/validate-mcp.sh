#!/bin/bash

# MCP Configuration Validation Script
# This script validates the MCP configuration and checks prerequisites

set -e

echo "🔍 Validating MCP Configuration..."
echo ""

# Check if mcp.json exists
if [ ! -f ".kiro/settings/mcp.json" ]; then
    echo "❌ Error: .kiro/settings/mcp.json not found"
    exit 1
fi
echo "✅ MCP configuration file exists"

# Validate JSON syntax
if ! python3 -m json.tool .kiro/settings/mcp.json > /dev/null 2>&1; then
    echo "❌ Error: Invalid JSON syntax in mcp.json"
    exit 1
fi
echo "✅ MCP configuration is valid JSON"

# Check prerequisites
echo ""
echo "🔍 Checking Prerequisites..."
echo ""

# Check UV
if command -v uv &> /dev/null; then
    UV_VERSION=$(uv --version)
    echo "✅ UV installed: $UV_VERSION"
else
    echo "⚠️  UV not found. Install with: curl -LsSf https://astral.sh/uv/install.sh | sh"
fi

# Check Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✅ Node.js installed: $NODE_VERSION"
else
    echo "⚠️  Node.js not found. Install Node.js 20+"
fi

# Check NPM
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo "✅ NPM installed: $NPM_VERSION"
else
    echo "⚠️  NPM not found. Install Node.js 20+"
fi

# Check AWS CLI
if command -v aws &> /dev/null; then
    AWS_VERSION=$(aws --version 2>&1 | cut -d' ' -f1)
    echo "✅ AWS CLI installed: $AWS_VERSION"
    
    # Check AWS credentials
    if aws sts get-caller-identity &> /dev/null; then
        echo "✅ AWS credentials configured"
    else
        echo "⚠️  AWS credentials not configured. Run: aws configure"
    fi
else
    echo "⚠️  AWS CLI not found. Install from: https://aws.amazon.com/cli/"
fi

# Check Git
if command -v git &> /dev/null; then
    GIT_VERSION=$(git --version | cut -d' ' -f3)
    echo "✅ Git installed: $GIT_VERSION"
else
    echo "⚠️  Git not found"
fi

# Check PostgreSQL client (optional)
if command -v psql &> /dev/null; then
    PSQL_VERSION=$(psql --version | cut -d' ' -f3)
    echo "✅ PostgreSQL client installed: $PSQL_VERSION"
else
    echo "ℹ️  PostgreSQL client not found (optional, needed for database testing)"
fi

echo ""
echo "🔍 Checking MCP Server Availability..."
echo ""

# Test if MCP servers can be accessed
echo "Testing AWS KB Retrieval server..."
if uvx --help &> /dev/null; then
    echo "✅ uvx command available"
else
    echo "⚠️  uvx command not available"
fi

echo ""
echo "📋 Configuration Summary:"
echo ""
cat .kiro/settings/mcp.json | python3 -m json.tool | grep -E '"(aws-kb-retrieval|postgres|filesystem|git|aws-cdk)"' | sed 's/"//g' | sed 's/,//g' | sed 's/^/  - /'

echo ""
echo "✅ MCP Configuration Validation Complete!"
echo ""
echo "Next steps:"
echo "  1. Install any missing prerequisites"
echo "  2. Configure AWS credentials if needed: aws configure"
echo "  3. Open Kiro and check MCP Server view"
echo "  4. Test MCP connections in Kiro"
echo ""
echo "For detailed setup instructions, see: .kiro/settings/MCP_SETUP.md"
