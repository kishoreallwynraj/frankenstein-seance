# Integration Tests - Complete Workflow Guide

This guide walks you through the complete workflow from setup to running tests.

## Prerequisites

- AWS account with deployed Frankenstein's Séance infrastructure
- AWS CLI configured with appropriate credentials
- Node.js 20+ installed
- Basic command-line tools (curl, jq)

## Step-by-Step Workflow

### Step 1: Navigate to Test Directory

```bash
cd backend/integration-tests
```

### Step 2: Install Dependencies

```bash
npm install
```

**Expected output:**
```
added 150 packages in 15s
```

### Step 3: Retrieve Endpoints from AWS

```bash
./get-endpoints.sh
```

**What happens:**
1. Queries your CloudFormation stack
2. Finds all deployed resources
3. Retrieves connection information
4. Generates `.env` file

**Expected output:**
```
=========================================
Frankenstein's Séance - Get Endpoints
=========================================

Stack Name: FrankensteinStack
Region: us-east-1

Checking AWS credentials...
✓ AWS credentials valid

Retrieving endpoints from AWS...

[1/6] Getting API Gateway REST endpoint...
✓ Found: https://abc123.execute-api.us-east-1.amazonaws.com/prod

[2/6] Getting WebSocket endpoint...
✓ Found: wss://xyz789.execute-api.us-east-1.amazonaws.com/prod

[3/6] Getting RDS database endpoint...
✓ Found: frankenstein.abc123.us-east-1.rds.amazonaws.com

[4/6] Getting Application Load Balancer endpoint...
✓ Found: alb-123.us-east-1.elb.amazonaws.com

[5/6] Getting S3 bucket...
✓ Found: frankenstein-bucket-abc123

[6/6] Checking Bedrock access...
✓ Bedrock accessible

=========================================
Summary
=========================================

Found 6 out of 6 endpoints

✓ Generated .env
```

**If some endpoints are not found:**
- Stack may not be fully deployed
- Stack name might be different (specify: `./get-endpoints.sh YourStackName`)
- Resources might be in different region (specify: `./get-endpoints.sh StackName us-west-2`)

### Step 4: Review Generated Configuration

```bash
cat .env
```

**Verify:**
- All URLs are present (not placeholder values)
- Database password is set
- Region is correct

**If needed, manually edit:**
```bash
nano .env
```

### Step 5: Test Connectivity

```bash
./test-connectivity.sh
```

**What happens:**
1. Tests each service endpoint
2. Verifies database connection
3. Checks AWS Bedrock access
4. Reports success/failure for each

**Expected output:**
```
=========================================
Backend Services - Connectivity Test
=========================================

Loading configuration from .env...
✓ Configuration loaded

=========================================
Testing API Gateway
=========================================

Testing REST API - /samples... ✓ OK (HTTP 200)
Testing REST API - /health... ✓ OK (HTTP 200)
Testing WebSocket API... ✓ OK

=========================================
Testing Database
=========================================

Testing PostgreSQL Connection... ✓ OK

=========================================
Testing Polyglot Services
=========================================

Testing Python Service... ✓ OK (HTTP 200)
Testing Node.js Service... ✓ OK (HTTP 200)
Testing Rust Service... ✓ OK (HTTP 200)

=========================================
Testing AWS Services
=========================================

Testing AWS Bedrock... ✓ OK

=========================================
Summary
=========================================

Total Tests: 8
Passed: 8
Failed: 0

Success Rate: 100%

✓ All services are accessible!

You can now run the integration tests:
  ./run-tests.sh
```

**If tests fail:**
- Check troubleshooting section in output
- Verify security groups allow your IP
- Ensure services are running (check ECS console)
- For private services, use VPN or run from EC2

### Step 6: Run Dry Run

```bash
./dry-run.sh
```

**What happens:**
1. Validates configuration
2. Tests basic API calls
3. Queries database
4. Submits sample analysis
5. Provides recommendations

**Expected output:**
```
=========================================
Integration Tests - Dry Run
=========================================

Loading configuration from .env...
✓ Configuration loaded

=========================================
Pre-flight Checks
=========================================

[1] Node.js installed
    ✓ PASS
[2] npm installed
    ✓ PASS
[3] curl installed
    ✓ PASS
[4] AWS CLI installed
    ✓ PASS

=========================================
Configuration Validation
=========================================

[5] API_GATEWAY_URL configured
    ✓ PASS
[6] WEBSOCKET_URL configured
    ✓ PASS
[7] DB_HOST configured
    ✓ PASS
[8] AWS_REGION configured
    ✓ PASS

=========================================
API Endpoint Tests
=========================================

[9] GET /samples
    ✓ PASS
    Response: 5
[10] GET /health
    ✓ PASS
    Response: healthy

=========================================
Database Tests
=========================================

[11] Database connection
    ✓ PASS
[12] Query sample_codes table
    ✓ PASS
    Response: 5

=========================================
Polyglot Services Tests
=========================================

[13] Python service health
    ✓ PASS
    Response: healthy
[14] Node.js service health
    ✓ PASS
    Response: healthy
[15] Rust service health
    ✓ PASS
    Response: healthy

=========================================
AWS Services Tests
=========================================

[16] AWS credentials valid
    ✓ PASS
[17] Bedrock accessible
    ✓ PASS

=========================================
Sample Analysis Test
=========================================

Submitting sample code for analysis...
    ✓ Analysis submitted
    Analysis ID: abc-123-def
    Waiting 3 seconds...
    ✓ History retrieved

=========================================
Summary
=========================================

Total Checks: 19
Passed: 19
Failed: 0

Success Rate: 100%

=========================================
Recommendations
=========================================

✓ All checks passed!

Your environment is ready for integration tests.

Next steps:
  1. Run full test suite: ./run-tests.sh
  2. Run specific suite: ./run-tests.sh analyze
  3. Run with coverage: ./run-tests.sh coverage
```

### Step 7: Run Integration Tests

#### Option A: Run All Tests

```bash
./run-tests.sh
```

**Duration:** ~5-10 minutes

**Expected output:**
```
=========================================
Backend Integration Tests
=========================================

Loading environment variables from .env...
✓ Environment variables loaded

----------------------------------------
Running: Analyze Endpoint Tests
----------------------------------------
✓ Analyze Endpoint Tests passed

----------------------------------------
Running: Samples Endpoint Tests
----------------------------------------
✓ Samples Endpoint Tests passed

----------------------------------------
Running: Upload Endpoint Tests
----------------------------------------
✓ Upload Endpoint Tests passed

----------------------------------------
Running: History Endpoint Tests
----------------------------------------
✓ History Endpoint Tests passed

----------------------------------------
Running: WebSocket Tests
----------------------------------------
✓ WebSocket Tests passed

----------------------------------------
Running: Database Tests
----------------------------------------
✓ Database Tests passed

----------------------------------------
Running: Polyglot Services Tests
----------------------------------------
✓ Polyglot Services Tests passed

----------------------------------------
Running: Bedrock Integration Tests
----------------------------------------
✓ Bedrock Integration Tests passed

=========================================
Test Summary
=========================================
All tests passed! ✓
```

#### Option B: Run Specific Test Suite

```bash
# Test only API endpoints
./run-tests.sh analyze

# Test only database
./run-tests.sh database

# Test only WebSocket
./run-tests.sh websocket
```

#### Option C: Run with Coverage

```bash
./run-tests.sh coverage
```

**Output includes:**
- Test results
- Coverage report
- HTML coverage report in `coverage/` directory

### Step 8: Review Results

#### View Test Output

Test results are displayed in the terminal with:
- ✓ Passed tests in green
- ✗ Failed tests in red
- Test duration
- Summary statistics

#### View Coverage Report

```bash
# Open HTML coverage report
open coverage/index.html  # macOS
xdg-open coverage/index.html  # Linux
```

#### Document Results

Use the template to document your test run:

```bash
cp TEST-RESULTS-TEMPLATE.md TEST-RESULTS-$(date +%Y%m%d).md
```

Edit the file with your actual results.

## Common Workflows

### Daily Development Workflow

```bash
# Quick validation
./dry-run.sh

# Run specific tests you're working on
./run-tests.sh analyze
```

### Pre-Deployment Workflow

```bash
# Full validation
./test-connectivity.sh
./dry-run.sh
./run-tests.sh

# Generate coverage report
./run-tests.sh coverage
```

### CI/CD Workflow

```bash
# In CI pipeline
./get-endpoints.sh
./test-connectivity.sh || exit 1
./dry-run.sh || exit 1
./run-tests.sh || exit 1
```

### Troubleshooting Workflow

```bash
# 1. Check configuration
cat .env

# 2. Test connectivity
./test-connectivity.sh

# 3. Run dry-run for detailed diagnostics
./dry-run.sh

# 4. Check specific service
curl $API_GATEWAY_URL/health

# 5. Check logs
aws logs tail /aws/lambda/orchestrator --follow
```

## Tips and Best Practices

### 1. Keep Configuration Updated

After infrastructure changes:
```bash
./get-endpoints.sh  # Refresh endpoints
./test-connectivity.sh  # Verify changes
```

### 2. Run Dry-Run Before Full Tests

Save time by catching issues early:
```bash
./dry-run.sh && ./run-tests.sh
```

### 3. Use Specific Test Suites During Development

Faster feedback loop:
```bash
# Working on analyze endpoint
./run-tests.sh analyze

# Working on database
./run-tests.sh database
```

### 4. Monitor Test Duration

If tests are slow:
- Check network latency
- Verify services are healthy
- Consider running from EC2 in same region

### 5. Clean Up Test Data

Tests create sessions and analyses. Clean up periodically:
```bash
# Connect to database
psql -h $DB_HOST -U $DB_USER -d $DB_NAME

# Delete old test data
DELETE FROM analyses WHERE session_id LIKE 'test-session-%';
DELETE FROM sessions WHERE session_id LIKE 'test-session-%';
```

## Troubleshooting

### Issue: get-endpoints.sh finds no endpoints

**Solution:**
```bash
# Check stack name
aws cloudformation list-stacks --region us-east-1

# Use correct stack name
./get-endpoints.sh YourActualStackName
```

### Issue: test-connectivity.sh fails for polyglot services

**Cause:** Services are in private subnet

**Solution:**
- Run tests from EC2 instance in same VPC
- Set up VPN connection
- Use AWS Systems Manager Session Manager

### Issue: Database connection fails

**Solution:**
```bash
# Check security group
aws ec2 describe-security-groups --filters "Name=group-name,Values=*frankenstein*"

# Add your IP to security group
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxx \
  --protocol tcp \
  --port 5432 \
  --cidr $(curl -s ifconfig.me)/32
```

### Issue: Bedrock tests fail

**Solution:**
```bash
# Check IAM permissions
aws iam get-user

# Test Bedrock access
aws bedrock list-foundation-models --region us-east-1

# Check if model is available
aws bedrock get-foundation-model \
  --model-identifier anthropic.claude-3-sonnet-20240229-v1:0 \
  --region us-east-1
```

## Next Steps

After successful test run:

1. **Document Results**
   - Fill out TEST-RESULTS-TEMPLATE.md
   - Note any issues or observations
   - Track coverage metrics

2. **Set Up CI/CD**
   - Add tests to GitHub Actions
   - Configure secrets
   - Set up automated runs

3. **Monitor in Production**
   - Run tests against staging before production
   - Set up alerts for test failures
   - Track test duration trends

4. **Maintain Tests**
   - Update tests when APIs change
   - Add tests for new features
   - Keep documentation current
