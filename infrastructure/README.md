# Frankenstein's Séance - Infrastructure

AWS CDK infrastructure for Frankenstein's Séance code analysis platform.

## Overview

This CDK project defines the complete AWS infrastructure for the application, including:

- **Frontend Hosting**: S3 + CloudFront for static website
- **API Gateway REST API**: HTTP API for backend services
- **API Gateway WebSocket API**: Real-time updates during analysis
- **Lambda Functions**: Serverless compute for upload, orchestration, history, and WebSocket handling
- **DynamoDB**: Connection tracking for WebSocket sessions
- **RDS PostgreSQL**: Relational database for analysis history and session data
- **Secrets Manager**: Secure credential storage for database access
- **KMS**: Customer-managed key for encrypting sensitive code content
- **VPC**: Private network for secure resources
- **S3 Buckets**: Storage for website and uploaded code files
- **ECS Fargate**: Container orchestration for polyglot microservices (Python, Node.js, Rust)
- **Application Load Balancer**: Internal routing for containerized services
- **AWS Cloud Map**: Service discovery for microservices communication

## Prerequisites

- Node.js 20+
- AWS CLI configured with credentials
- AWS CDK CLI: `npm install -g aws-cdk`
- TypeScript

## Project Structure

```
infrastructure/
├── bin/
│   └── app.ts              # CDK app entry point
├── lib/
│   └── frankenstein-stack.ts  # Main stack definition
├── scripts/
│   ├── deploy.sh           # Deployment script
│   └── destroy.sh          # Destruction script
├── cdk.json                # CDK configuration
├── tsconfig.json           # TypeScript configuration
└── package.json            # Dependencies and scripts
```

## Configuration

### AWS Account and Region

The stack uses environment variables for AWS account and region:

```bash
export AWS_ACCOUNT_ID=123456789012
export AWS_REGION=us-east-1
```

Or use the default AWS CLI configuration:

```bash
aws configure
```

### CDK Context

Additional configuration can be set in `cdk.json` under the `context` key.

## Deployment

### First-time Setup

1. Build Lambda functions:
```bash
# Upload Handler
cd backend/upload-handler
npm install
npm run build
cd ../..

# Orchestrator
cd backend/orchestrator
npm install
npm run build
cd ../..

# History Handler
cd backend/history-handler
npm install
npm run build
cd ../..
```

2. Install infrastructure dependencies:
```bash
cd infrastructure
npm install
```

3. Bootstrap CDK (one-time per account/region):
```bash
npm run bootstrap
```

### Deploy Stack

Using the deployment script:
```bash
./scripts/deploy.sh
```

Or manually:
```bash
npm run build
npm run deploy
```

### Initialize Database

After deployment, initialize the database schema:
```bash
npm run init-db
```

This will connect to RDS and run the schema migrations and seed data.

**Note:** The deploy command uses `--require-approval never` flag for automated deployments. This means:
- ✅ No interactive prompts during deployment
- ✅ Suitable for CI/CD pipelines
- ✅ Faster deployment workflow

If you want to review changes before deploying:
```bash
npm run diff    # Review changes first
npm run deploy  # Then deploy automatically
```

### View Stack Outputs

After deployment, view the outputs:
```bash
aws cloudformation describe-stacks \
  --stack-name FrankensteinSeanceStack \
  --query 'Stacks[0].Outputs'
```

Key outputs:
- `WebsiteURL`: CloudFront URL for the frontend
- `ApiURL`: API Gateway REST endpoint
- `WebSocketURL`: WebSocket API endpoint for real-time updates
- `WebsiteBucketName`: S3 bucket for website files
- `CodeBucketName`: S3 bucket for uploaded code
- `ConnectionsTableName`: DynamoDB table for WebSocket connections
- `PolyglotALBDnsName`: Internal ALB DNS for polyglot services
- `EcsClusterName`: ECS cluster name for container services
- `DatabaseEndpoint`: RDS PostgreSQL endpoint address
- `DatabasePort`: RDS PostgreSQL port
- `DatabaseName`: Database name (frankenstein_seance)
- `DatabaseSecretArn`: ARN of the secret containing database credentials
- `EncryptionKeyId`: KMS key ID for data encryption
- `EncryptionKeyArn`: KMS key ARN for data encryption

## Development

### Build TypeScript

```bash
npm run build
```

### Watch Mode

```bash
npm run watch
```

### Synthesize CloudFormation

```bash
npm run synth
```

### View Differences

```bash
npm run diff
```

## Destruction

To destroy all resources:

```bash
./scripts/destroy.sh
```

Or manually:
```bash
npm run destroy
```

⚠️ **Warning**: This will permanently delete all resources and data!

## Stack Resources

### Frontend
- **S3 Bucket**: Static file storage (not configured as website hosting)
  - Note: Website hosting mode (websiteIndexDocument/websiteErrorDocument) is disabled
  - Incompatible with CloudFront Origin Access Identity (OAI)
  - CloudFront serves content directly from S3 bucket using OAI
- **CloudFront Distribution**: CDN with HTTPS
  - Handles index.html routing via error responses
  - Provides HTTPS and caching
- **Origin Access Identity**: Secure S3 access (requires non-website bucket)

### API
- **API Gateway REST API**: HTTP API with CORS and request validation
- **API Gateway WebSocket API**: Real-time bidirectional communication
  - CloudWatch logging disabled to simplify deployment (no account-level configuration required)
  - Monitor via Lambda function logs and API Gateway metrics instead
  - Routes: `$connect`, `$disconnect`, `$default`
- **Lambda Functions**:
  - Upload Handler (512MB, 30s timeout) - Built from `backend/upload-handler/dist`
  - Orchestrator (1024MB, 5min timeout) - Built from `backend/orchestrator/dist`, with WebSocket posting permissions
  - History Handler (256MB, 10s timeout) - Built from `backend/history-handler/dist`
  - WebSocket Connect Handler (256MB, 10s timeout)
  - WebSocket Disconnect Handler (256MB, 10s timeout)
  - WebSocket Default Handler (256MB, 10s timeout)

### Storage
- **Code Bucket**: Uploaded code files (30-day lifecycle)
- **DynamoDB Table**: WebSocket connection mappings with TTL (2-hour expiration)
- **RDS PostgreSQL**: Analysis history and session data
- **Secrets Manager**: Secure database credential storage
- **KMS Key**: Customer-managed encryption key for sensitive code content
  - Automatic key rotation enabled
  - Used by Lambda functions for encrypt/decrypt operations
  - Alias: `frankenstein-seance-encryption`
- **Encryption**: S3-managed encryption at rest, RDS encryption enabled

### Network
- **VPC**: 2 AZs with public and private subnets
- **NAT Gateway**: Outbound internet for private subnets

### Polyglot Services (ECS Fargate)
- **ECS Cluster**: Container orchestration for microservices
- **Fargate Services**: Python, Node.js, and Rust analysis services
- **Application Load Balancer**: Internal ALB for service routing
  - Health checks at `/health` endpoint (30s interval, 5s timeout)
  - No container-level health checks (ALB target group checks are sufficient)
- **AWS Cloud Map**: Service discovery with private DNS namespace (polyglot.local)
- **Auto Scaling**: CPU and memory-based scaling for each service

### Monitoring
- **CloudWatch Dashboard**: Centralized monitoring dashboard (FrankensteinSeance)
- **CloudWatch Logs**: Lambda function logs (7-day retention)
- **API Gateway Logging**: Request/response logging with metrics
- **ECS Container Insights**: Container-level metrics and logs
- **ALB Health Checks**: Target group health monitoring for all services
- **CloudWatch Alarms**: Critical alerts for errors, latency, CPU, memory, and database
- **SNS Topic**: Alarm notifications (frankenstein-seance-alarms)
- **RDS Performance Insights**: Database query performance monitoring (7-day retention)
- **Metrics Collection**: API Gateway, Lambda, ECS, and RDS metrics

## Cost Estimation

Estimated monthly costs (light usage):
- CloudFront: ~$1-5
- API Gateway REST: ~$3.50 per million requests
- API Gateway WebSocket: ~$1.00 per million messages
- Lambda: Free tier eligible
- DynamoDB: Free tier eligible (on-demand pricing)
- S3: ~$0.50
- VPC NAT Gateway: ~$32
- ECS Fargate (3 services): ~$15-20
- Application Load Balancer: ~$16
- RDS PostgreSQL (db.t4g.micro): ~$15-20
- Secrets Manager: ~$0.40
- KMS: ~$1.00 (key storage) + $0.03 per 10,000 requests

**Total**: ~$86-112/month

## Security

- All S3 buckets have public access blocked
- S3 website hosting disabled (incompatible with OAI security)
- CloudFront Origin Access Identity (OAI) for secure S3 access
- Encryption at rest enabled (S3, RDS, KMS)
- Customer-managed KMS key for sensitive code content
- Automatic KMS key rotation enabled
- HTTPS enforced via CloudFront
- VPC for private resources
- IAM least privilege policies
- CloudWatch logging enabled
- Lambda functions granted encrypt/decrypt permissions as needed

## Troubleshooting

### Bootstrap Error

If you see "CDK bootstrap required":
```bash
cdk bootstrap aws://ACCOUNT-ID/REGION
```

### Permission Errors

Ensure your AWS credentials have sufficient permissions:
- CloudFormation
- S3
- Lambda
- API Gateway
- CloudFront
- VPC/EC2
- IAM

### Stack Update Failures

View CloudFormation events:
```bash
aws cloudformation describe-stack-events \
  --stack-name FrankensteinSeanceStack
```

## Monitoring

Comprehensive CloudWatch monitoring is configured for all services. See detailed documentation:

- **[CloudWatch Monitoring Guide](./CLOUDWATCH-MONITORING.md)** - Complete monitoring setup documentation
- **[Monitoring Quick Reference](./MONITORING-QUICK-REFERENCE.md)** - Common commands and queries

### Quick Start

1. **View Dashboard**:
   ```bash
   # Get dashboard URL from stack outputs
   aws cloudformation describe-stacks \
     --stack-name FrankensteinStack \
     --query 'Stacks[0].Outputs[?OutputKey==`DashboardURL`].OutputValue' \
     --output text
   ```

2. **Subscribe to Alarms**:
   ```bash
   # Get SNS topic ARN
   TOPIC_ARN=$(aws cloudformation describe-stacks \
     --stack-name FrankensteinStack \
     --query 'Stacks[0].Outputs[?OutputKey==`AlarmTopicArn`].OutputValue' \
     --output text)
   
   # Subscribe with email
   aws sns subscribe \
     --topic-arn $TOPIC_ARN \
     --protocol email \
     --notification-endpoint your-email@example.com
   ```

3. **Test Monitoring**:
   ```bash
   ./test-monitoring.sh
   ```

### What's Monitored

- ✅ API Gateway: Requests, errors, latency
- ✅ Lambda Functions: Invocations, errors, duration, throttles
- ✅ ECS Services: CPU, memory utilization
- ✅ RDS Database: Connections, CPU, memory, query latency
- ✅ Alarms: 15+ critical alarms with SNS notifications
- ✅ Logs: Centralized log aggregation with 7-day retention

## Next Steps

After infrastructure is deployed:

1. Deploy frontend to S3 bucket
2. Implement Lambda function code
3. Set up RDS database (Task 21)
4. Deploy polyglot services (Task 19)
5. Subscribe to alarm notifications
6. Review CloudWatch dashboard

## Documentation

- [API Gateway Setup](./API-GATEWAY-SETUP.md) - REST and WebSocket API configuration
- [RDS Setup](./RDS-SETUP.md) - PostgreSQL database configuration
- [Secrets Manager Integration](./SECRETS-MANAGER-INTEGRATION.md) - Database credentials management
- [Polyglot Services Deployment](./POLYGLOT-SERVICES-DEPLOYMENT.md) - ECS Fargate services
- [CloudWatch Monitoring](./CLOUDWATCH-MONITORING.md) - Comprehensive monitoring setup
- [Async Monitoring](./ASYNC-MONITORING.md) - Async analysis processing monitoring
- [Async Monitoring Quick Reference](./ASYNC-MONITORING-QUICK-REFERENCE.md) - Async monitoring commands
- [Monitoring Quick Reference](./MONITORING-QUICK-REFERENCE.md) - Common monitoring commands
- [Quick Deploy Guide](./QUICK-DEPLOY-GUIDE.md) - Step-by-step deployment
- [Quick Reference](./QUICK-REFERENCE.md) - Common commands and troubleshooting

## Resources

- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [CDK API Reference](https://docs.aws.amazon.com/cdk/api/v2/)
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)
- [CloudWatch Documentation](https://docs.aws.amazon.com/cloudwatch/)
- [RDS Performance Insights](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PerfInsights.html)
