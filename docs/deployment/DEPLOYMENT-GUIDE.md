# Frankenstein's Séance - Deployment Guide (Option 1)

## 🚀 Complete Deployment & Testing Steps

This guide walks you through deploying the CDK stack to AWS and testing all components.

---

## Prerequisites Checklist

Before starting, ensure you have:

- [ ] AWS Account with appropriate permissions
- [ ] AWS CLI installed and configured (`aws --version`)
- [ ] AWS CDK CLI installed (`npm install -g aws-cdk`)
- [ ] Node.js 20+ installed (`node --version`)
- [ ] Docker installed and running (`docker --version`)
- [ ] Git repository initialized

---

## Phase 1: Pre-Deployment Setup (15 minutes)

### Step 1.1: Verify AWS Credentials

```bash
# Check AWS credentials are configured
aws sts get-caller-identity

# Expected output:
# {
#     "UserId": "...",
#     "Account": "123456789012",
#     "Arn": "arn:aws:iam::123456789012:user/your-user"
# }

# Set your AWS region (if not already set)
export AWS_DEFAULT_REGION=us-east-1
aws configure set region us-east-1
```

### Step 1.2: Install CDK CLI (if not installed)

```bash
# Install AWS CDK globally
npm install -g aws-cdk

# Verify installation
cdk --version
# Should show: 2.x.x or higher
```

### Step 1.3: Build All Lambda Functions

```bash
# Build Upload Handler
cd backend/upload-handler
npm install
npm run build
cd ../..

# Build Orchestrator
cd backend/orchestrator
npm install
npm run build
cd ../..

# Build History Handler
cd backend/history-handler
npm install
npm run build
cd ../..

# Verify all dist folders exist
ls -la backend/upload-handler/dist/
ls -la backend/orchestrator/dist/
ls -la backend/history-handler/dist/
```

### Step 1.4: Build Database Client Library

```bash
cd backend/database
npm install
npm run build
cd ../..
```

### Step 1.5: Verify Docker is Running

```bash
# Check Docker is running
docker info

# If not running, start Docker Desktop or Docker daemon
```

---

## Phase 2: CDK Deployment (20-30 minutes)

### Step 2.1: Install Infrastructure Dependencies

```bash
cd infrastructure
npm install
```

### Step 2.2: Build Infrastructure Code

```bash
npm run build

# Verify no TypeScript errors
# Expected: Clean build with exit code 0
```

### Step 2.3: Bootstrap CDK (First Time Only)

```bash
# Bootstrap CDK in your AWS account/region
cdk bootstrap

# Expected output:
# ✅  Environment aws://123456789012/us-east-1 bootstrapped
```

**Note**: This creates a CDKToolkit stack with S3 bucket and ECR repository for CDK assets.

### Step 2.4: Review What Will Be Deployed

```bash
# See the CloudFormation template that will be created
cdk synth

# Review the changes that will be made
cdk diff
```

### Step 2.5: Deploy the Stack

```bash
# Deploy the complete infrastructure
cdk deploy

# You'll be prompted to approve IAM changes and security group changes
# Type 'y' and press Enter to proceed
```

**Expected Duration**: 15-25 minutes

**What's Being Created**:
- VPC with public/private subnets (2 AZs)
- NAT Gateway
- S3 buckets (website, code storage)
- CloudFront distribution
- API Gateway (REST + WebSocket)
- 3 Lambda functions
- RDS PostgreSQL database
- ECS cluster with 3 Fargate services
- DynamoDB table
- KMS encryption key
- CloudWatch dashboard and alarms
- IAM roles and security groups

### Step 2.6: Save Stack Outputs

```bash
# Get all stack outputs
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs' \
  --output table > stack-outputs.txt

# View outputs
cat stack-outputs.txt

# Save specific outputs as environment variables
export API_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' --output text)

export WS_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebSocketURL`].OutputValue' --output text)

export WEBSITE_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebsiteURL`].OutputValue' --output text)

export CODE_BUCKET=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`CodeBucketName`].OutputValue' --output text)

export DB_ENDPOINT=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DatabaseEndpoint`].OutputValue' --output text)

export DB_SECRET_ARN=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DatabaseSecretArn`].OutputValue' --output text)

# Display saved variables
echo "API URL: $API_URL"
echo "WebSocket URL: $WS_URL"
echo "Website URL: $WEBSITE_URL"
echo "Code Bucket: $CODE_BUCKET"
echo "Database Endpoint: $DB_ENDPOINT"
```

---

## Phase 3: Database Initialization (5 minutes)

### Step 3.1: Wait for RDS to Be Available

```bash
# Check RDS status
aws rds describe-db-instances \
  --query 'DBInstances[?DBName==`frankenstein_seance`].[DBInstanceIdentifier,DBInstanceStatus]' \
  --output table

# Wait until status is "available" (may take 5-10 minutes)
```

### Step 3.2: Initialize Database Schema

```bash
# Still in infrastructure directory
npm run init-db

# This runs: ts-node scripts/init-database.ts
# Which will:
# 1. Connect to RDS using credentials from Secrets Manager
# 2. Create all tables from database/schema.sql
# 3. Seed sample codes from database/seed-samples.sql
```

**Expected Output**:
```
✅ Connected to database
✅ Schema created successfully
✅ Sample codes seeded
✅ Database initialization complete
```

### Step 3.3: Verify Database Setup

```bash
# Get database credentials
DB_PASSWORD=$(aws secretsmanager get-secret-value \
  --secret-id $DB_SECRET_ARN \
  --query SecretString --output text | jq -r '.password')

# Connect to database (requires psql client)
psql -h $DB_ENDPOINT -U frankenstein_admin -d frankenstein_seance

# Once connected, run:
\dt  # List tables
SELECT COUNT(*) FROM sample_codes;  # Should show 5 samples
\q   # Quit
```

---

## Phase 4: Testing (30 minutes)

### Test 1: API Gateway Health Check

```bash
# Test samples endpoint (doesn't require authentication)
curl -X GET "${API_URL}samples" | jq

# Expected: JSON array with 5 sample codes
```

**Expected Response**:
```json
[
  {
    "id": "...",
    "title": "Memory Leak in Python",
    "language": "python",
    "code": "...",
    "description": "..."
  },
  ...
]
```

### Test 2: Upload Handler

```bash
# Test upload endpoint
curl -X POST "${API_URL}upload" \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "test.py",
    "language": "python",
    "fileSize": 1024
  }' | jq

# Expected: Upload URL and metadata
```

**Expected Response**:
```json
{
  "uploadUrl": "https://...",
  "key": "...",
  "expiresIn": 3600
}
```

### Test 3: WebSocket Connection

```bash
# Install wscat if not already installed
npm install -g wscat

# Connect to WebSocket
wscat -c "${WS_URL}?sessionId=test-session-123"

# You should see:
# Connected (press CTRL+C to quit)

# Send a test message
> {"action": "ping"}

# Press CTRL+C to disconnect
```

### Test 4: Lambda Function Logs

```bash
# View Upload Handler logs
aws logs tail /aws/lambda/FrankensteinStack-UploadHandler --follow &

# View Orchestrator logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow &

# View History Handler logs
aws logs tail /aws/lambda/FrankensteinStack-HistoryHandler --follow &

# Stop tailing logs
# Press CTRL+C
```

### Test 5: ECS Services Health

```bash
# Check ECS cluster
aws ecs describe-clusters \
  --clusters frankenstein-polyglot-services \
  --query 'clusters[0].[clusterName,status,runningTasksCount]' \
  --output table

# Check Python service
aws ecs describe-services \
  --cluster frankenstein-polyglot-services \
  --services python-service \
  --query 'services[0].[serviceName,status,runningCount,desiredCount]' \
  --output table

# Check Node.js service
aws ecs describe-services \
  --cluster frankenstein-polyglot-services \
  --services nodejs-service \
  --query 'services[0].[serviceName,status,runningCount,desiredCount]' \
  --output table

# Check Rust service
aws ecs describe-services \
  --cluster frankenstein-polyglot-services \
  --services rust-service \
  --query 'services[0].[serviceName,status,runningCount,desiredCount]' \
  --output table

# All should show: status=ACTIVE, runningCount=1, desiredCount=1
```

### Test 6: ECS Service Logs

```bash
# View Python service logs
aws logs tail /aws/ecs/python-service --follow &

# View Node.js service logs
aws logs tail /aws/ecs/nodejs-service --follow &

# View Rust service logs
aws logs tail /aws/ecs/rust-service --follow &

# Stop tailing
# Press CTRL+C
```

### Test 7: RDS Database Connection

```bash
# Check RDS metrics
aws rds describe-db-instances \
  --db-instance-identifier $(aws rds describe-db-instances \
    --query 'DBInstances[?DBName==`frankenstein_seance`].DBInstanceIdentifier' \
    --output text) \
  --query 'DBInstances[0].[DBInstanceStatus,Engine,EngineVersion,AllocatedStorage]' \
  --output table
```

### Test 8: CloudWatch Dashboard

```bash
# Get dashboard URL
DASHBOARD_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' --output text)

echo "Open CloudWatch Dashboard: $DASHBOARD_URL"

# Or open directly
open "$DASHBOARD_URL"  # macOS
xdg-open "$DASHBOARD_URL"  # Linux
```

### Test 9: CloudWatch Alarms

```bash
# List all alarms
aws cloudwatch describe-alarms \
  --alarm-name-prefix "FrankensteinSeance" \
  --query 'MetricAlarms[*].[AlarmName,StateValue,StateReason]' \
  --output table

# All alarms should be in "OK" or "INSUFFICIENT_DATA" state
```

### Test 10: S3 Buckets

```bash
# List website bucket
aws s3 ls s3://$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebsiteBucketName`].OutputValue' --output text)

# List code bucket
aws s3 ls s3://$CODE_BUCKET

# Both should be empty (frontend not deployed yet)
```

---

## Phase 5: Integration Testing (15 minutes)

### Test 11: End-to-End Upload Flow

Create a test script:

```bash
cat > test-upload.sh << 'EOF'
#!/bin/bash
set -e

API_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' --output text)

echo "1. Getting upload URL..."
UPLOAD_RESPONSE=$(curl -s -X POST "${API_URL}upload" \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "test.py",
    "language": "python",
    "fileSize": 100
  }')

echo "Upload Response: $UPLOAD_RESPONSE"

UPLOAD_URL=$(echo $UPLOAD_RESPONSE | jq -r '.uploadUrl')
FILE_KEY=$(echo $UPLOAD_RESPONSE | jq -r '.key')

echo "2. Uploading test file..."
echo "print('Hello, World!')" > /tmp/test.py

curl -X PUT "$UPLOAD_URL" \
  --upload-file /tmp/test.py \
  -H "Content-Type: text/plain"

echo "3. Verifying file in S3..."
CODE_BUCKET=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`CodeBucketName`].OutputValue' --output text)

aws s3 ls s3://$CODE_BUCKET/$FILE_KEY

echo "✅ Upload flow test complete!"
EOF

chmod +x test-upload.sh
./test-upload.sh
```

### Test 12: Sample Code Retrieval

```bash
# Get all samples
curl -s "${API_URL}samples" | jq '.[0]'

# Should return first sample code with all metadata
```

### Test 13: History Endpoint (Empty State)

```bash
# Get history (should be empty initially)
curl -s -X GET "${API_URL}history" \
  -H "X-Session-Id: test-session-123" | jq

# Expected: Empty array []
```

---

## Phase 6: Monitoring Setup (5 minutes)

### Step 6.1: View CloudWatch Dashboard

```bash
# Open dashboard in browser
DASHBOARD_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' --output text)

echo "CloudWatch Dashboard: $DASHBOARD_URL"
```

### Step 6.2: Set Up Alarm Notifications (Optional)

```bash
# Create SNS topic for alarm notifications
aws sns create-topic --name frankenstein-seance-alarms

# Subscribe your email
aws sns subscribe \
  --topic-arn arn:aws:sns:us-east-1:YOUR_ACCOUNT_ID:frankenstein-seance-alarms \
  --protocol email \
  --notification-endpoint your-email@example.com

# Update alarms to send to SNS (would need to update CDK stack)
```

---

## Phase 7: Cost Monitoring (5 minutes)

### Step 7.1: Enable Cost Allocation Tags

```bash
# Tag the stack for cost tracking
aws cloudformation update-stack \
  --stack-name FrankensteinStack \
  --use-previous-template \
  --tags Key=Project,Value=FrankensteinSeance Key=Environment,Value=Development
```

### Step 7.2: Check Current Costs

```bash
# Get current month costs (requires Cost Explorer API enabled)
aws ce get-cost-and-usage \
  --time-period Start=$(date -d "$(date +%Y-%m-01)" +%Y-%m-%d),End=$(date +%Y-%m-%d) \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --group-by Type=TAG,Key=Project
```

---

## Verification Checklist

After deployment, verify:

- [ ] CDK stack deployed successfully
- [ ] All Lambda functions created
- [ ] RDS database is available
- [ ] ECS services are running (3/3)
- [ ] API Gateway endpoints respond
- [ ] WebSocket connection works
- [ ] Database schema created
- [ ] Sample codes seeded
- [ ] CloudWatch dashboard visible
- [ ] CloudWatch alarms configured
- [ ] S3 buckets created
- [ ] CloudFront distribution active

---

## Troubleshooting

### Issue: CDK Bootstrap Fails

```bash
# Check if already bootstrapped
aws cloudformation describe-stacks --stack-name CDKToolkit

# If exists, skip bootstrap
# If not, ensure AWS credentials have sufficient permissions
```

### Issue: Lambda Functions Not Working

```bash
# Check Lambda function exists
aws lambda list-functions --query 'Functions[?contains(FunctionName, `Frankenstein`)].FunctionName'

# Check Lambda logs for errors
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --since 10m
```

### Issue: ECS Services Not Starting

```bash
# Check service events
aws ecs describe-services \
  --cluster frankenstein-polyglot-services \
  --services python-service \
  --query 'services[0].events[0:5]'

# Common issues:
# - Docker image build failed
# - Insufficient memory/CPU
# - Health check failing
```

### Issue: RDS Connection Timeout

```bash
# Check security group allows Lambda access
aws ec2 describe-security-groups \
  --filters "Name=group-name,Values=*Database*" \
  --query 'SecurityGroups[0].IpPermissions'

# Verify Lambda is in VPC
aws lambda get-function-configuration \
  --function-name FrankensteinStack-Orchestrator \
  --query 'VpcConfig'
```

### Issue: High Costs

```bash
# Most expensive resources:
# 1. NAT Gateway (~$32/month) - Required for Lambda/ECS internet access
# 2. RDS t4g.micro (~$12/month, free tier: $0)
# 3. ECS Fargate (~$11/month for 3 services)

# To reduce costs:
# - Stop ECS services when not in use
# - Use RDS snapshots and delete instance
# - Remove NAT Gateway (breaks Lambda/ECS internet access)
```

---

## Next Steps

After successful deployment:

1. **Task 26**: Build and deploy frontend
2. **Test end-to-end**: Upload code → Analyze → View results
3. **Monitor costs**: Check AWS Cost Explorer daily
4. **Set up CI/CD**: Automate deployments
5. **Add custom domain**: Configure Route 53 + ACM certificate

---

## Cleanup (When Done Testing)

To avoid ongoing costs:

```bash
# Destroy the entire stack
cd infrastructure
cdk destroy

# Confirm deletion when prompted
# Type 'y' and press Enter

# Verify deletion
aws cloudformation describe-stacks --stack-name FrankensteinStack
# Should return: Stack with id FrankensteinStack does not exist
```

**Note**: This will delete all resources including:
- RDS database (all data lost)
- S3 buckets (all files deleted)
- CloudWatch logs
- All other AWS resources

---

## Summary

**Total Time**: ~90 minutes
- Pre-deployment: 15 min
- Deployment: 25 min
- Database setup: 5 min
- Testing: 30 min
- Monitoring: 5 min
- Cost setup: 5 min
- Buffer: 5 min

**Estimated Monthly Cost**: ~$66 (~$54 with free tier)

**What's Working**:
✅ Complete AWS infrastructure
✅ API Gateway with REST + WebSocket
✅ 3 Lambda functions
✅ RDS PostgreSQL database
✅ 3 ECS Fargate services
✅ CloudWatch monitoring
✅ S3 storage
✅ CloudFront CDN

**What's Next**:
- Frontend deployment (Task 26)
- End-to-end testing
- Production hardening
