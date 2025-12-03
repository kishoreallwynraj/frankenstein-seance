# MCP Server Setup and Testing Guide

## Overview

This document provides detailed instructions for setting up and testing the Model Context Protocol (MCP) servers configured for the Frankenstein's Séance project.

## Prerequisites

### 1. Install UV (Python Package Manager)

UV is required to run most MCP servers. Install it using one of these methods:

```bash
# macOS/Linux (recommended)
curl -LsSf https://astral.sh/uv/install.sh | sh

# With pip
pip install uv

# With Homebrew (macOS)
brew install uv

# Verify installation
uv --version
```

### 2. Install Node.js and NPM

Required for the AWS CDK MCP server:

```bash
# Verify installation
node --version  # Should be 20+
npm --version
```

### 3. Configure AWS Credentials

```bash
# Configure AWS CLI
aws configure

# You'll need:
# - AWS Access Key ID
# - AWS Secret Access Key
# - Default region: us-east-1
# - Default output format: json

# Verify configuration
aws sts get-caller-identity
```

## MCP Server Configuration

The MCP servers are configured in `.kiro/settings/mcp.json`. Here's what each server does:

### 1. AWS Knowledge Base Retrieval

**Purpose**: Provides AWS documentation and best practices for Lambda, S3, RDS, and other services.

**Command**: `uvx mcp-server-aws-kb-retrieval`

**Environment Variables**:
- `AWS_REGION`: us-east-1
- `FASTMCP_LOG_LEVEL`: ERROR

**Testing**:
```bash
# Test the server manually
uvx mcp-server-aws-kb-retrieval --help
```

**Usage in Kiro**:
- Ask questions about AWS services
- Get documentation for Lambda functions
- Learn about S3 bucket configurations
- Understand RDS best practices

### 2. PostgreSQL Database Server

**Purpose**: Database management for RDS PostgreSQL instances.

**Command**: `uvx mcp-server-postgres`

**Environment Variables**:
- `POSTGRES_CONNECTION_STRING`: Connection string to your RDS instance
- `FASTMCP_LOG_LEVEL`: ERROR

**Setup**:
```bash
# Set connection string (replace with your RDS details)
export POSTGRES_CONNECTION_STRING="postgresql://admin:password@your-rds-endpoint.us-east-1.rds.amazonaws.com:5432/frankenstein_seance"

# Or add to your shell profile (~/.bashrc, ~/.zshrc)
echo 'export POSTGRES_CONNECTION_STRING="postgresql://admin:password@host:5432/frankenstein_seance"' >> ~/.bashrc
```

**Testing**:
```bash
# Test connection (after RDS is deployed)
psql "$POSTGRES_CONNECTION_STRING" -c "SELECT version();"
```

**Usage in Kiro**:
- Execute SQL queries
- Explore database schema
- Manage tables and data
- Run migrations

### 3. File System Server

**Purpose**: File operations for build and deployment tasks.

**Command**: `uvx mcp-server-filesystem ${workspaceFolder}`

**Auto-Approved Tools**:
- `read_file`: Read file contents
- `list_directory`: List directory contents

**Testing**:
```bash
# Test the server
uvx mcp-server-filesystem . --help
```

**Usage in Kiro**:
- Automated file reading during builds
- Directory exploration
- File management for deployments

### 4. Git Server

**Purpose**: Version control operations.

**Command**: `uvx mcp-server-git --repository ${workspaceFolder}`

**Auto-Approved Tools**:
- `git_status`: Check repository status
- `git_diff`: View changes
- `git_log`: View commit history

**Testing**:
```bash
# Test git operations
git status
git log --oneline -5
```

**Usage in Kiro**:
- Track code changes
- View commit history
- Manage branches
- Deployment tracking

### 5. AWS CDK Server

**Purpose**: Infrastructure as Code operations.

**Command**: `npx -y @modelcontextprotocol/server-aws-cdk`

**Environment Variables**:
- `AWS_REGION`: us-east-1

**Testing**:
```bash
# Test CDK CLI
npx -y aws-cdk --version

# List CDK stacks (after infrastructure is created)
cd infrastructure
npx cdk list
```

**Usage in Kiro**:
- Deploy CDK stacks
- Update infrastructure
- View stack outputs
- Manage AWS resources

## Testing MCP Connections in Kiro

### Method 1: MCP Server View

1. Open Kiro
2. Navigate to the MCP Server view in the feature panel
3. Check that all servers show as "Connected"
4. Click on each server to view available tools
5. Test individual tools through the interface

### Method 2: Command Palette

1. Open Command Palette (Cmd/Ctrl + Shift + P)
2. Search for "MCP"
3. Select "MCP: List Servers"
4. Verify all configured servers are listed
5. Select "MCP: Test Connection" for each server

### Method 3: Chat Interface

Test each server by asking Kiro questions:

```
# Test AWS KB Retrieval
"What are the best practices for Lambda function configuration?"

# Test PostgreSQL (after RDS deployment)
"Show me the schema for the analyses table"

# Test File System
"List all files in the frontend directory"

# Test Git
"What are the recent commits?"

# Test AWS CDK
"What CDK stacks are defined in this project?"
```

## Troubleshooting

### UV Not Found

```bash
# Add UV to PATH
export PATH="$HOME/.cargo/bin:$PATH"

# Or reinstall
curl -LsSf https://astral.sh/uv/install.sh | sh
```

### AWS Credentials Not Configured

```bash
# Reconfigure AWS CLI
aws configure

# Or set environment variables
export AWS_ACCESS_KEY_ID="your-access-key"
export AWS_SECRET_ACCESS_KEY="your-secret-key"
export AWS_DEFAULT_REGION="us-east-1"
```

### PostgreSQL Connection Failed

```bash
# Verify RDS instance is running
aws rds describe-db-instances --db-instance-identifier frankenstein-seance

# Check security group allows connections
# Verify connection string format
# Format: postgresql://username:password@host:port/database
```

### MCP Server Won't Start

```bash
# Check UV installation
uv --version

# Try running server manually
uvx mcp-server-aws-kb-retrieval

# Check logs in Kiro's output panel
# Look for error messages
```

### NPX Command Not Found

```bash
# Install Node.js 20+
# Verify npm is in PATH
npm --version

# Clear npm cache
npm cache clean --force
```

## Security Considerations

### Credentials Management

- Never commit AWS credentials to git
- Use AWS IAM roles when possible
- Rotate credentials regularly
- Use least-privilege access policies

### Database Connections

- Store connection strings in environment variables
- Use AWS Secrets Manager for production
- Encrypt connections with SSL/TLS
- Restrict database access by IP

### Auto-Approval

The following tools are auto-approved for convenience:
- File system: `read_file`, `list_directory`
- Git: `git_status`, `git_diff`, `git_log`

All other operations require manual approval for security.

## Customization

### Disabling Servers

Edit `.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "postgres": {
      "disabled": true,
      ...
    }
  }
}
```

### Auto-Approving Tools

Add tools to the `autoApprove` array:

```json
{
  "mcpServers": {
    "git": {
      "autoApprove": ["git_status", "git_diff", "git_log", "git_commit"],
      ...
    }
  }
}
```

### Disabling Specific Tools

Add tools to the `disabledTools` array:

```json
{
  "mcpServers": {
    "filesystem": {
      "disabledTools": ["delete_file", "move_file"],
      ...
    }
  }
}
```

## Next Steps

1. ✅ Install UV and configure AWS credentials
2. ✅ Verify MCP configuration is valid
3. ⏳ Deploy RDS instance (Task 21)
4. ⏳ Configure PostgreSQL connection string
5. ⏳ Test all MCP servers in Kiro
6. ⏳ Use MCP servers during development

## Resources

- [MCP Documentation](https://modelcontextprotocol.io/)
- [UV Installation Guide](https://docs.astral.sh/uv/getting-started/installation/)
- [AWS CLI Configuration](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-quickstart.html)
- [Kiro MCP Guide](https://docs.kiro.ai/mcp)
