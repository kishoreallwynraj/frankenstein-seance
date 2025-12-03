# Frankenstein's Séance - Infrastructure Quick Reference

## 🚀 Quick Deploy

```bash
# Build Lambda functions
cd backend/upload-handler && npm install && npm run build && cd ../..
cd backend/orchestrator && npm install && npm run build && cd ../..
cd backend/history-handler && npm install && npm run build && cd ../..

# Build infrastructure
cd infrastructure
npm install
npm run build

# Deploy (automated, no approval prompts)
npm run deploy

# Or use CDK directly
cdk deploy --require-approval never

# Initialize database (after deployment)
npm run init-db
```

## 📊 Stack Outputs

```bash
# Get all outputs
aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[*].[OutputKey,OutputValue]' --output table

# Get specific output
aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebsiteURL`].OutputValue' --output text
```

## 🔍 Monitoring

### Dashboard
```bash
# Open CloudWatch dashboard
open "https://console.aws.amazon.com/cloudwatch/home?region=us-east-1#dashboards:name=FrankensteinSeance"
```

### Logs
```bash
# Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow

# REST API Gateway logs
aws logs tail /aws/apigateway/frankenstein-seance --follow

# WebSocket API Gateway logs (disabled - use Lambda logs instead)
# aws logs tail /aws/apigateway/frankenstein-websocket --follow

# WebSocket Lambda handler logs
aws logs tail /aws/lambda/FrankensteinStack-WebSocketConnectHandler --follow

# ECS logs
aws logs tail /aws/ecs/python-service --follow
```

### Alarms
```bash
# List all alarms
aws cloudwatch describe-alarms --alarm-name-prefix "FrankensteinSeance"

# Get alarm state
aws cloudwatch describe-alarms --alarm-names "FrankensteinSeance-API-5xx-Errors"
```

## 🧪 Testing

### REST API
```bash
API_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' --output text)

# Test samples endpoint
curl ${API_URL}samples

# Test upload
curl -X POST ${API_URL}upload \
  -H "Content-Type: application/json" \
  -d '{"filename": "test.py", "language": "python"}'
```

### WebSocket
```bash
WS_URL=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebSocketURL`].OutputValue' --output text)

# Connect with wscat
npm install -g wscat
wscat -c "${WS_URL}?sessionId=test-session"
```

### Database
```bash
# Get database endpoint
DB_ENDPOINT=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DatabaseEndpoint`].OutputValue' --output text)

# Get credentials from Secrets Manager
SECRET_ARN=$(aws cloudformation describe-stacks --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`DatabaseSecretArn`].OutputValue' --output text)

aws secretsmanager get-secret-value --secret-id $SECRET_ARN \
  --query SecretString --output text | jq -r '.password'
```

## 🔧 Maintenance

### Update Lambda
```bash
# Rebuild
cd backend/orchestrator && npm run build

# Redeploy
cd ../../infrastructure && cdk deploy
```

### Update ECS Service
```bash
# Rebuild Docker image
cd services/python-service && docker build -t python-service .

# Redeploy
cd ../../infrastructure && cdk deploy
```

### Database Backup
```bash
# Create manual snapshot
aws rds create-db-snapshot \
  --db-instance-identifier $(aws rds describe-db-instances \
    --query 'DBInstances[?DBName==`frankenstein_seance`].DBInstanceIdentifier' \
    --output text) \
  --db-snapshot-identifier frankenstein-backup-$(date +%Y%m%d)
```

## 🗑️ Cleanup

```bash
# Destroy stack
cdk destroy

# Verify deletion
aws cloudformation describe-stacks --stack-name FrankensteinStack
```

## 📦 Resources

### Lambda Functions
- **Upload Handler**: Handles file uploads (compiled from `backend/upload-handler/dist`)
- **Orchestrator**: Main AI analysis orchestration (compiled from `backend/orchestrator/dist`)
- **History Handler**: Retrieves history and samples (compiled from `backend/history-handler/dist`)

### ECS Services
- **Python Service**: Port 8001, FastAPI
- **Node.js Service**: Port 8002, Express
- **Rust Service**: Port 8003, Axum

### Databases
- **RDS PostgreSQL**: Main application database
- **DynamoDB**: WebSocket connection tracking

### Storage
- **Website Bucket**: Frontend static files
- **Code Bucket**: Uploaded code files (30-day lifecycle)

## 🔐 Security

### Secrets
```bash
# Get database credentials
aws secretsmanager get-secret-value --secret-id frankenstein-seance-db-credentials

# Get KMS key
aws kms describe-key --key-id alias/frankenstein-seance-encryption
```

### IAM Roles
```bash
# List Lambda roles
aws iam list-roles --query 'Roles[?contains(RoleName, `FrankensteinStack`)].RoleName'

# Get role policies
aws iam list-attached-role-policies --role-name FrankensteinStack-OrchestratorRole
```

## 💰 Cost Tracking

```bash
# Get current month costs
aws ce get-cost-and-usage \
  --time-period Start=$(date -d "$(date +%Y-%m-01)" +%Y-%m-%d),End=$(date +%Y-%m-%d) \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --filter file://<(echo '{
    "Tags": {
      "Key": "aws:cloudformation:stack-name",
      "Values": ["FrankensteinStack"]
    }
  }')
```

## 🆘 Troubleshooting

### Lambda Timeout
```bash
# Increase timeout
aws lambda update-function-configuration \
  --function-name FrankensteinStack-Orchestrator \
  --timeout 600
```

### ECS Service Not Starting
```bash
# Check service events
aws ecs describe-services \
  --cluster frankenstein-polyglot-services \
  --services python-service \
  --query 'services[0].events[0:5]'
```

### Database Connection Failed
```bash
# Check security group
aws ec2 describe-security-groups \
  --filters "Name=group-name,Values=*Database*" \
  --query 'SecurityGroups[0].IpPermissions'
```

## 📞 Support

- **CloudWatch Dashboard**: Monitor all services
- **CloudWatch Alarms**: Get notified of issues
- **CloudWatch Logs**: Debug problems
- **AWS Support**: For AWS-specific issues

## 🔗 Useful Links

- [CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
- [RDS Best Practices](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_BestPractices.html)
- [ECS Best Practices](https://docs.aws.amazon.com/AmazonECS/latest/bestpracticesguide/)

## 📝 Notes

- All resources have `RemovalPolicy.DESTROY` for easy cleanup
- Free tier eligible: RDS t4g.micro (first 12 months)
- Most expensive: NAT Gateway (~$32/month)
- Auto-scaling configured for all services
- Logs retained for 1 week
