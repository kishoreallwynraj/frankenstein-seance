# Frontend-Backend Integration Quick Reference

## Quick Start

### Deploy Everything
```bash
# 1. Deploy infrastructure (if not already done)
cd infrastructure && npm run deploy && cd ..

# 2. Initialize database (if not already done)
./scripts/init-db-final.sh

# 3. Deploy frontend with backend integration
./scripts/deploy-frontend-with-backend.sh
```

### Test Integration
```bash
cd backend/integration-tests
./run-tests.sh
```

## Architecture Overview

```
┌─────────────────┐
│   CloudFront    │ ← User accesses website
└────────┬────────┘
         │
         ├─→ S3 (Static Assets)
         │
         ├─→ API Gateway (REST)
         │   └─→ Lambda Functions
         │       ├─→ Upload Handler
         │       ├─→ Orchestrator
         │       └─→ History Handler
         │
         └─→ WebSocket API
             └─→ WebSocket Handler
                 └─→ DynamoDB (Connections)
```

## API Endpoints

### REST API
- **Base URL**: Retrieved from CDK output `ApiURL`
- **Format**: `https://{api-id}.execute-api.{region}.amazonaws.com/prod`

#### Endpoints:
```
POST   /analyze          - Start code analysis
GET    /history          - Get analysis history
GET    /history/:id      - Get specific analysis
DELETE /history          - Clear history
GET    /samples          - Get sample codes
POST   /upload           - Upload code file
```

### WebSocket API
- **Base URL**: Retrieved from CDK output `WebSocketURL`
- **Format**: `wss://{api-id}.execute-api.{region}.amazonaws.com/prod`

#### Message Types:
```javascript
// Incoming messages
{ type: 'persona_response', data: { persona: {...} } }
{ type: 'synthesis', data: { synthesis: {...} } }
{ type: 'complete', data: {} }
{ type: 'error', data: { error: 'message' } }
```

## Environment Variables

### Development (`.env`)
```env
VITE_API_URL=http://localhost:4000/api
VITE_WS_URL=ws://localhost:4000/ws
```

### Production (`.env.production`)
```env
VITE_API_URL=https://abc123.execute-api.us-east-1.amazonaws.com/prod
VITE_WS_URL=wss://xyz789.execute-api.us-east-1.amazonaws.com/prod
```

## Request/Response Examples

### 1. Upload File
```javascript
const formData = new FormData();
formData.append('file', file);
formData.append('sessionId', sessionId);

const response = await fetch(`${API_URL}/upload`, {
  method: 'POST',
  headers: { 'X-Session-Id': sessionId },
  body: formData
});

// Response
{
  "fileUrl": "s3://bucket/path/to/file",
  "fileId": "unique-file-id"
}
```

### 2. Start Analysis
```javascript
const response = await fetch(`${API_URL}/analyze`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Session-Id': sessionId
  },
  body: JSON.stringify({
    sessionId,
    code: "function hello() { console.log('world'); }",
    filename: "test.js",
    language: "javascript"
  })
});

// Response
{
  "analysisId": "analysis-123",
  "websocketUrl": "wss://...",
  "status": "processing"
}
```

### 3. Get History
```javascript
const response = await fetch(`${API_URL}/history`, {
  headers: { 'X-Session-Id': sessionId }
});

// Response
[
  {
    "id": "analysis-123",
    "sessionId": "session-456",
    "filename": "test.js",
    "language": "javascript",
    "status": "completed",
    "createdAt": "2024-01-01T00:00:00Z",
    "personaResponses": [...],
    "synthesis": {...}
  }
]
```

### 4. WebSocket Connection
```javascript
const ws = new WebSocket(WS_URL);

ws.onopen = () => {
  console.log('Connected');
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'persona_response':
      // Handle persona response
      break;
    case 'synthesis':
      // Handle synthesis
      break;
    case 'complete':
      // Analysis complete
      ws.close();
      break;
  }
};
```

## Error Handling

### API Errors
```javascript
try {
  const response = await apiClient.analyze(request);
} catch (error) {
  // Error format: "HTTP 400: Invalid code format - Code is empty"
  console.error(error.message);
}
```

### WebSocket Errors
```javascript
ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};

ws.onclose = (event) => {
  if (event.code !== 1000) {
    console.error('WebSocket closed unexpectedly:', event.code, event.reason);
  }
};
```

## Session Management

### Session ID Generation
```javascript
// Generated on app load
const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Stored in localStorage
localStorage.setItem('frankenstein_session', JSON.stringify({
  sessionId,
  createdAt: new Date().toISOString()
}));
```

### Session Headers
All API requests include:
```
X-Session-Id: session-1234567890-abc123def
```

## State Persistence

### Saved to localStorage
```javascript
{
  "currentAnalysis": {...},
  "personaResponses": [...],
  "synthesis": {...},
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### Restored on Page Load
- Current analysis
- Persona responses
- Synthesis results
- Session ID

## Deployment Workflow

### Initial Deployment
```bash
# 1. Deploy infrastructure
cd infrastructure
npm install
npm run deploy
cd ..

# 2. Initialize database
./scripts/init-db-final.sh

# 3. Deploy frontend
./scripts/deploy-frontend-with-backend.sh
```

### Update Frontend Only
```bash
# Make changes to frontend code
# Then deploy
./scripts/deploy-frontend-with-backend.sh
```

### Update Backend Only
```bash
# Make changes to backend code
cd infrastructure
npm run deploy
```

## Monitoring

### CloudWatch Logs
```bash
# API Gateway logs
aws logs tail /aws/apigateway/frankenstein-api --follow

# Lambda logs
aws logs tail /aws/lambda/orchestrator --follow
aws logs tail /aws/lambda/upload-handler --follow
aws logs tail /aws/lambda/websocket-handler --follow

# WebSocket logs
aws logs tail /aws/apigateway/frankenstein-websocket --follow
```

### Metrics
```bash
# API Gateway metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApiGateway \
  --metric-name Count \
  --dimensions Name=ApiName,Value=frankenstein-api \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-01T23:59:59Z \
  --period 3600 \
  --statistics Sum
```

## Debugging

### Browser DevTools
1. **Network Tab**:
   - Check API requests/responses
   - Verify request headers
   - Check response status codes

2. **WS Tab**:
   - Monitor WebSocket connection
   - View messages in real-time
   - Check connection state

3. **Console**:
   - API client logs all requests
   - WebSocket client logs connections
   - Error messages displayed

### Common Issues

#### CORS Errors
```
Access to fetch at '...' from origin '...' has been blocked by CORS policy
```
**Solution**: Check API Gateway CORS configuration in CDK stack

#### WebSocket Connection Failed
```
WebSocket connection to 'wss://...' failed
```
**Solution**: 
- Check WebSocket API is deployed
- Verify URL format (wss:// not https://)
- Check browser console for details

#### 403 Forbidden
```
HTTP 403: Forbidden
```
**Solution**:
- Check API Gateway authorization
- Verify session ID is being sent
- Check Lambda execution role permissions

#### 500 Internal Server Error
```
HTTP 500: Internal Server Error
```
**Solution**:
- Check Lambda function logs
- Verify environment variables
- Check database connection
- Verify polyglot services are running

## Performance Tips

### Caching
- CloudFront caches static assets (1 year)
- index.html not cached (always fresh)
- API responses not cached (dynamic)

### Optimization
- Web components lazy loaded
- Code splitting for routes
- Gzip compression enabled
- Minified production builds

### Cost Optimization
- CloudFront reduces origin requests
- Lambda concurrency limits set
- DynamoDB on-demand pricing
- S3 lifecycle policies for old files

## Security

### Best Practices
- ✅ HTTPS/WSS only
- ✅ CORS properly configured
- ✅ Session-based authentication
- ✅ No sensitive data in localStorage
- ✅ CloudFront provides DDoS protection
- ✅ S3 bucket not publicly accessible
- ✅ Lambda functions have minimal IAM permissions

### Headers
```
Content-Security-Policy: default-src 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
```

## Useful Commands

### Get Stack Outputs
```bash
aws cloudformation describe-stacks \
  --stack-name frankensteinseancestack \
  --query 'Stacks[0].Outputs'
```

### Invalidate CloudFront
```bash
aws cloudfront create-invalidation \
  --distribution-id E1234567890ABC \
  --paths "/*"
```

### Check S3 Bucket
```bash
aws s3 ls s3://frankenstein-website-bucket/
```

### Test API Endpoint
```bash
curl -X POST https://api-url/analyze \
  -H "Content-Type: application/json" \
  -H "X-Session-Id: test-session" \
  -d '{"code":"test","language":"javascript","filename":"test.js","sessionId":"test-session"}'
```

## Support

### Documentation
- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [API Gateway Documentation](https://docs.aws.amazon.com/apigateway/)
- [CloudFront Documentation](https://docs.aws.amazon.com/cloudfront/)
- [WebSocket API Documentation](https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-websocket-api.html)

### Logs Location
- Infrastructure: `infrastructure/cdk.out/`
- Frontend build: `frontend/shell-react/dist/`
- CloudWatch: AWS Console → CloudWatch → Logs

### Getting Help
1. Check CloudWatch logs for errors
2. Review browser console for client-side issues
3. Test API endpoints with curl
4. Verify CDK stack outputs are correct
5. Check this documentation for common issues
