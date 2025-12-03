# Integration Tests - Quick Start Guide

## 3-Minute Automated Setup

### 1. Install Dependencies (1 min)

```bash
cd backend/integration-tests
npm install
```

### 2. Auto-Configure Environment (1 min)

```bash
# Automatically retrieve all endpoints from AWS
./get-endpoints.sh

# This will:
# - Query your deployed CDK stack
# - Find all service endpoints
# - Generate .env file automatically
```

### 3. Verify Connectivity (30 sec)

```bash
# Test all services are accessible
./test-connectivity.sh
```

### 4. Dry Run (30 sec)

```bash
# Quick validation before full tests
./dry-run.sh
```

### 5. Run Full Tests (varies)

```bash
# Run all tests
./run-tests.sh

# Or run specific suite
./run-tests.sh analyze
```

## Manual Setup (if needed)

If automatic setup doesn't work:

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
# Minimum required configuration
API_GATEWAY_URL=https://your-api.execute-api.us-east-1.amazonaws.com/prod
WEBSOCKET_URL=wss://your-ws.execute-api.us-east-1.amazonaws.com/prod
DB_HOST=your-db.us-east-1.rds.amazonaws.com
DB_PASSWORD=your-password
```

## Common Commands

### Setup & Configuration
```bash
./get-endpoints.sh              # Auto-retrieve all endpoints from AWS
./get-endpoints.sh MyStack us-west-2  # Specify stack name and region
./test-connectivity.sh          # Test connectivity to all services
./dry-run.sh                    # Quick validation before full tests
```

### Running Tests
```bash
# Run all tests
npm test
./run-tests.sh

# Run with coverage
npm run test:coverage
./run-tests.sh coverage

# Run specific suite
./run-tests.sh analyze      # Analyze endpoint
./run-tests.sh samples      # Samples endpoint
./run-tests.sh upload       # Upload endpoint
./run-tests.sh history      # History endpoint
./run-tests.sh websocket    # WebSocket
./run-tests.sh database     # Database
./run-tests.sh polyglot     # Polyglot services
./run-tests.sh bedrock      # Bedrock AI

# Verbose output
npm run test:verbose
```

## Test Suites Overview

| Suite | Tests | Duration | Description |
|-------|-------|----------|-------------|
| analyze | 20+ | ~30s | /analyze endpoint tests |
| samples | 15+ | ~10s | /samples endpoint tests |
| upload | 25+ | ~20s | /upload endpoint tests |
| history | 20+ | ~30s | /history endpoint tests |
| websocket | 15+ | ~35s | WebSocket real-time tests |
| database | 25+ | ~20s | PostgreSQL operations |
| polyglot | 30+ | ~25s | Python/Node/Rust services |
| bedrock | 20+ | ~60s | AWS Bedrock AI integration |

## Troubleshooting

### Connection Errors

```bash
# Test API Gateway
curl $API_GATEWAY_URL/samples

# Test Database
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT 1"

# Test Polyglot Services
curl http://your-alb:8001/health  # Python
curl http://your-alb:8002/health  # Node.js
curl http://your-alb:8003/health  # Rust
```

### Permission Errors (Bedrock)

```bash
# Check AWS credentials
aws sts get-caller-identity

# Test Bedrock access
aws bedrock list-foundation-models --region us-east-1
```

### Database Errors

```bash
# Verify schema
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "\dt"

# Check sample codes
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT COUNT(*) FROM sample_codes"
```

## Expected Results

### All Tests Pass

```
========================================
Test Summary
========================================
✓ All tests passed!

Total: 170 tests
Passed: 170
Failed: 0
Duration: 4m 32s
```

### Some Tests Fail

```
========================================
Test Summary
========================================
Some tests failed:
  ✗ websocket
  ✗ bedrock

Check logs for details.
```

## Next Steps

1. ✅ Tests passing? Great! Document results in TEST-RESULTS-TEMPLATE.md
2. ❌ Tests failing? Check troubleshooting section above
3. 📊 Want coverage? Run `./run-tests.sh coverage`
4. 🔄 CI/CD? See README.md for GitHub Actions example

## Need Help?

- 📖 Full documentation: `README.md`
- 🐛 Troubleshooting: `README.md#troubleshooting`
- 📝 Test results template: `TEST-RESULTS-TEMPLATE.md`
- 💬 Check CloudWatch logs for backend errors
