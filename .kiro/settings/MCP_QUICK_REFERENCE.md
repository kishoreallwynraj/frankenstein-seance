# MCP Quick Reference Card

## Available MCP Servers

| Server | Purpose | Key Tools |
|--------|---------|-----------|
| **aws-kb-retrieval** | AWS documentation & best practices | Query AWS docs, get service info |
| **postgres** | Database management | Execute queries, explore schema |
| **filesystem** | File operations | Read files, list directories |
| **git** | Version control | Status, diff, log, commit |
| **aws-cdk** | Infrastructure as Code | Deploy stacks, manage resources |

## Common Commands in Kiro Chat

### AWS Documentation
```
"What are Lambda best practices?"
"How do I configure S3 bucket policies?"
"Show me RDS PostgreSQL configuration options"
"What's the best way to set up API Gateway?"
```

### Database Operations
```
"Show me the database schema"
"List all tables in the database"
"Execute: SELECT * FROM analyses LIMIT 10"
"What indexes exist on the analyses table?"
```

### File System
```
"List all files in the frontend directory"
"Show me the contents of package.json"
"What files are in the backend/orchestrator folder?"
"Read the contents of the design document"
```

### Git Operations
```
"What's the current git status?"
"Show me the last 5 commits"
"What files have changed?"
"Show the diff for the last commit"
```

### AWS CDK
```
"List all CDK stacks"
"Deploy the infrastructure stack"
"Show the outputs of the deployed stack"
"What resources are in the stack?"
```

## Auto-Approved Operations

These operations run automatically without confirmation:

### File System
- ✅ `read_file` - Read file contents
- ✅ `list_directory` - List directory contents

### Git
- ✅ `git_status` - Check repository status
- ✅ `git_diff` - View changes
- ✅ `git_log` - View commit history

## Configuration File Location

`.kiro/settings/mcp.json`

## Quick Setup Check

```bash
# Validate configuration
./.kiro/settings/validate-mcp.sh

# Check UV installation
uv --version

# Check AWS credentials
aws sts get-caller-identity

# Check Node.js
node --version
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Server not connecting | Check prerequisites with validation script |
| AWS credentials error | Run `aws configure` |
| UV not found | Install: `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| PostgreSQL connection failed | Set `POSTGRES_CONNECTION_STRING` environment variable |
| NPX command not found | Install Node.js 20+ |

## Environment Variables

```bash
# AWS Configuration
export AWS_REGION="us-east-1"
export AWS_ACCESS_KEY_ID="your-key"
export AWS_SECRET_ACCESS_KEY="your-secret"

# PostgreSQL Connection
export POSTGRES_CONNECTION_STRING="postgresql://user:pass@host:5432/db"
```

## Security Notes

- 🔒 Never commit credentials to git
- 🔒 Use environment variables for sensitive data
- 🔒 Review auto-approved operations
- 🔒 Use least-privilege AWS IAM policies

## Resources

- Full Setup Guide: `.kiro/settings/MCP_SETUP.md`
- MCP Documentation: https://modelcontextprotocol.io/
- Kiro MCP Guide: https://docs.kiro.ai/mcp
