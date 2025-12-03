# Quick Start: Frontend-Backend Integration

## 🚀 Deploy in 3 Steps

### Step 1: Deploy Infrastructure
```bash
cd infrastructure
npm install
npm run deploy
cd ..
```

### Step 2: Initialize Database
```bash
./scripts/init-db-final.sh
```

### Step 3: Deploy Frontend
```bash
./scripts/deploy-frontend-with-backend.sh
```

## ✅ Verify Deployment

```bash
# Test the integration
cd backend/integration-tests
./run-tests.sh
cd ../..

# Get your website URL
aws cloudformation describe-stacks \
  --stack-name frankensteinseancestack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebsiteURL`].OutputValue' \
  --output text
```

## 🧪 Test End-to-End

1. Open the website URL in your browser
2. Upload a code file or select a sample
3. Watch the real-time analysis with persona responses
4. Verify the synthesis results display
5. Refresh the page - state should persist

## 📊 Monitor

```bash
# Watch API logs
aws logs tail /aws/apigateway/frankenstein-api --follow

# Watch Lambda logs
aws logs tail /aws/lambda/orchestrator --follow

# Watch WebSocket logs
aws logs tail /aws/apigateway/frankenstein-websocket --follow
```

## 🔧 Troubleshooting

### CORS Error
```bash
# Check API Gateway CORS in infrastructure/lib/frankenstein-stack.ts
# Redeploy: cd infrastructure && npm run deploy
```

### WebSocket Connection Failed
```bash
# Check WebSocket URL format (should be wss://)
cat frontend/shell-react/.env.production

# Verify WebSocket API deployed
aws apigatewayv2 get-apis --query 'Items[?Name==`frankenstein-websocket`]'
```

### 500 Error
```bash
# Check Lambda logs
aws logs tail /aws/lambda/orchestrator --follow

# Check polyglot services
aws ecs list-tasks --cluster frankenstein-cluster
```

## 📚 Documentation

- **Detailed Guide**: `TASK-27-FRONTEND-BACKEND-INTEGRATION.md`
- **API Reference**: `FRONTEND-BACKEND-INTEGRATION-GUIDE.md`
- **Completion Summary**: `TASK-27-COMPLETION-SUMMARY.md`

## 🎯 What Changed

- ✅ Removed all mock/simulation code
- ✅ Integrated real API calls
- ✅ Connected WebSocket for real-time updates
- ✅ Implemented file upload to S3
- ✅ Added comprehensive error handling
- ✅ Created automated deployment scripts

## 💡 Key Files

```
frontend/shell-react/
├── src/
│   ├── services/
│   │   ├── api.ts              ← Real API client
│   │   └── websocket.ts        ← WebSocket client
│   └── App.tsx                 ← No more mocks!
├── .env.production             ← Production config
└── configure-api-endpoints.sh  ← Auto-configure

Scripts:
├── deploy-frontend-with-backend.sh      ← Deploy everything
└── test-frontend-backend-integration.sh ← Test integration
```

## 🔐 Security

- ✅ HTTPS/WSS only
- ✅ CORS configured
- ✅ Session-based auth
- ✅ CloudFront protection
- ✅ S3 not public

## 💰 Cost Estimate

- CloudFront: ~$1-5/month
- API Gateway: ~$3.50/million requests
- Lambda: ~$0.20/million requests
- S3: ~$0.023/GB
- RDS: ~$15-30/month (t4g.micro)
- Total: ~$20-40/month for moderate usage

## 🎉 Success!

Your application is now fully integrated and ready for production use!

Visit your website and start analyzing code with legendary programmers! 👻
