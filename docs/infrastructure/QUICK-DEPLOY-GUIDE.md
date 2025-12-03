# Quick Deploy Guide - Polyglot Services

## Prerequisites

1. **AWS CLI configured**
   ```bash
   aws configure
   # Enter your AWS Access Key ID, Secret Access Key, and region
   ```

2. **Docker installed and running**
   ```bash
   docker --version
   # Should show Docker version 20.x or higher
   ```

3. **Node.js 20+ installed**
   ```bash
   node --version
   # Should show v20.x or higher
   ```

4. **CDK CLI installed**
   ```bash
   npm install -g aws-cdk
   cdk --version
   ```

## Quick Deploy (5 Steps)

### Step 1: Install Dependencies
```bash
cd infrastructure
npm install
```

### Step 2: Bootstrap CDK (First Time Only)
```bash
npm run bootstrap
```

This creates the necessary S3 bucket and IAM roles for CDK deployments.

### Step 3: Build TypeScript
```bash
npm run build
```

### Step 4: Review Changes (Optional)
```bash
npm run synth
# Or to see what will change:
npm run diff
```

### Step 5: Deploy
```bash
npm run deploy
```

This will:
- Build Docker images for Python, Node.js, and Rust services
- Create ECR repositories and push images
- Create ECS cluster and Fargate services
- Set up ALB and target groups
- Configure service discovery
- Create RDS PostgreSQL database
- Generate and store database credentials in Secrets Manager
- Create KMS key for data encryption with automatic rotation
- Deploy all infrastructure

**Deployment time**: 10-15 minutes

**Note:** Deployment runs automatically without approval prompts (uses `--require-approval never` flag). This enables:
- ✅ Automated CI/CD deployments
- ✅ Faster deployment workflow
- ✅ No interactive prompts

To review changes before deploying, run `npm run diff` first.

## Verify Deployment

### Check Stack Status
```bash
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].StackStatus'
```

Should show: `"CREATE_COMPLETE"` or `"UPDATE_COMPLETE"`

### Run Test Script
```bash
./scripts/test-polyglot-services.sh
```

### Check ECS Services
```bash
aws ecs list-services --cluster frankenstein-polyglot-services
```

### View Service Logs
```bash
# Python service
aws logs tail /aws/ecs/python-service --follow

# Node.js service
aws logs tail /aws/ecs/nodejs-service --follow

# Rust service
aws logs tail /aws/ecs/rust-service --follow
```

## Get Service URLs

```bash
# Get stack outputs
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs'
```

Service URLs (from within VPC):
- Python: `http://python-service.polyglot.local:8001`
- Node.js: `http://nodejs-service.polyglot.local:8002`
- Rust: `http://rust-service.polyglot.local:8003`

## Test Services (From Lambda or EC2 in VPC)

```bash
# Health checks
curl http://python-service.polyglot.local:8001/health
curl http://nodejs-service.polyglot.local:8002/health
curl http://rust-service.polyglot.local:8003/health

# Analysis endpoint
curl -X POST http://python-service.polyglot.local:8001/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "code": "def hello():\n    print(\"world\")",
    "language": "python",
    "issues": []
  }'
```

## Update Services

After making changes to service code:

```bash
# Rebuild and redeploy
cd infrastructure
npm run deploy
```

CDK will automatically:
1. Rebuild Docker images
2. Push new images to ECR
3. Update ECS task definitions
4. Perform rolling deployment (zero downtime)

## Rollback

If something goes wrong:

```bash
# Rollback to previous version
aws cloudformation cancel-update-stack --stack-name FrankensteinStack

# Or destroy and redeploy
npm run destroy
npm run deploy
```

## Destroy Everything

To remove all resources and stop charges:

```bash
cd infrastructure
npm run destroy
```

**Warning**: This will delete all services, logs, and data!

## Troubleshooting

### Build Fails
```bash
# Check TypeScript errors
npm run build

# Check CDK synth
npm run synth
```

### Docker Build Fails
```bash
# Test Docker builds locally
cd ../services/python-service
docker build -t test-python .

cd ../nodejs-service
docker build -t test-nodejs .

cd ../rust-service
docker build -t test-rust .
```

### Services Not Starting
```bash
# Check ECS service events
aws ecs describe-services \
  --cluster frankenstein-polyglot-services \
  --services python-service

# Check CloudWatch logs
aws logs tail /aws/ecs/python-service --follow
```

### Can't Reach Services
1. Verify Lambda is in same VPC
2. Check security groups
3. Test DNS resolution from Lambda
4. Check NAT Gateway configuration

## Cost Management

### Check Current Costs
```bash
# View ECS costs
aws ce get-cost-and-usage \
  --time-period Start=2024-01-01,End=2024-01-31 \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --filter file://ecs-filter.json
```

### Stop Services to Save Costs
```bash
# Scale down to 0 tasks
aws ecs update-service \
  --cluster frankenstein-polyglot-services \
  --service python-service \
  --desired-count 0

# Repeat for other services
```

### Start Services Again
```bash
# Scale back up
aws ecs update-service \
  --cluster frankenstein-polyglot-services \
  --service python-service \
  --desired-count 1
```

## Monitoring

### CloudWatch Dashboard
1. Go to CloudWatch Console
2. Navigate to Container Insights
3. Select ECS cluster: `frankenstein-polyglot-services`
4. View metrics for CPU, Memory, Network

### Set Up Alarms
```bash
# Example: High CPU alarm
aws cloudwatch put-metric-alarm \
  --alarm-name python-service-high-cpu \
  --alarm-description "Alert when CPU > 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/ECS \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2
```

## Next Steps

1. ✅ Deploy infrastructure
2. ✅ Verify services are healthy
3. ✅ Test orchestrator integration
4. ✅ Configure monitoring and alarms
5. ✅ Load test services
6. ✅ Optimize costs

## Support

For issues or questions:
1. Check CloudWatch Logs
2. Review ECS service events
3. Check ALB target health
4. Review CDK deployment logs
5. Consult `POLYGLOT-SERVICES-DEPLOYMENT.md` for detailed troubleshooting

## Useful Commands

```bash
# List all stacks
aws cloudformation list-stacks

# Describe ECS cluster
aws ecs describe-clusters --clusters frankenstein-polyglot-services

# List running tasks
aws ecs list-tasks --cluster frankenstein-polyglot-services

# View task details
aws ecs describe-tasks \
  --cluster frankenstein-polyglot-services \
  --tasks <task-arn>

# Check ALB target health
aws elbv2 describe-target-health \
  --target-group-arn <target-group-arn>

# View recent logs
aws logs tail /aws/ecs/python-service --since 1h
```

## Architecture Summary

```
┌─────────────────────────────────────────┐
│  ECS Cluster (Fargate)                  │
│  ┌──────────┐ ┌──────────┐ ┌─────────┐ │
│  │ Python   │ │ Node.js  │ │  Rust   │ │
│  │ :8001    │ │ :8002    │ │ :8003   │ │
│  └────┬─────┘ └────┬─────┘ └────┬────┘ │
│       │            │            │       │
│  ┌────┴────────────┴────────────┴────┐  │
│  │  Application Load Balancer        │  │
│  └───────────────┬───────────────────┘  │
│                  │                       │
│  ┌───────────────┴───────────────────┐  │
│  │  Service Discovery (Cloud Map)    │  │
│  │  - python-service.polyglot.local  │  │
│  │  - nodejs-service.polyglot.local  │  │
│  │  - rust-service.polyglot.local    │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**Status**: Ready to deploy! 🚀
