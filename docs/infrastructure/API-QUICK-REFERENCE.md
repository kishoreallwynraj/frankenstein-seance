# API Gateway Quick Reference

## REST API Endpoints

### Base URL
After deployment: `https://{api-id}.execute-api.{region}.amazonaws.com/prod`

### Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|------|
| POST | /upload | Upload code file | None |
| POST | /analyze | Start analysis | Session ID |
| GET | /history | Get analysis history | Session ID |
| GET | /history/{id} | Get specific analysis | Session ID |
| DELETE | /history | Clear history | Session ID |
| GET | /samples | Get sample codes | None |

### Request Examples

#### Upload File
```bash
curl -X POST $API_URL/upload \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "example.py",
    "language": "python",
    "fileSize": 1024
  }'
```

#### Analyze Code
```bash
curl -X POST $API_URL/analyze \
  -H "Content-Type: application/json" \
  -H "X-Session-Id: your-session-id" \
  -d '{
    "sessionId": "your-session-id",
    "code": "print(\"hello\")",
    "filename": "test.py",
    "language": "python"
  }'
```

#### Get History
```bash
curl $API_URL/history \
  -H "X-Session-Id: your-session-id"
```

## WebSocket API

### Connection URL
After deployment: `wss://{api-id}.execute-api.{region}.amazonaws.com/prod`

### Connect
```javascript
const ws = new WebSocket('wss://your-ws-url/prod?sessionId=your-session-id');

ws.onopen = () => console.log('Connected');
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Received:', message);
};
```

### Message Types

#### Progress Update
```json
{
  "type": "progress",
  "data": {
    "message": "Analyzing code...",
    "step": 1,
    "totalSteps": 5
  }
}
```

#### Persona Response
```json
{
  "type": "persona_response",
  "data": {
    "persona": "Grace Hopper",
    "era": "1960s",
    "response": "Your code needs better documentation...",
    "codeExample": "# Add comments here"
  }
}
```

#### Synthesis
```json
{
  "type": "synthesis",
  "data": {
    "summary": "Overall assessment...",
    "recommendations": ["Fix X", "Improve Y"]
  }
}
```

#### Complete
```json
{
  "type": "complete",
  "data": {
    "analysisId": "uuid",
    "status": "success"
  }
}
```

#### Error
```json
{
  "type": "error",
  "data": {
    "message": "Analysis failed",
    "error": "Details..."
  }
}
```

## Environment Variables

Set these in your frontend `.env` file:

```bash
VITE_API_URL=https://your-api-id.execute-api.region.amazonaws.com/prod
VITE_WS_URL=wss://your-api-id.execute-api.region.amazonaws.com/prod
```

## Getting API URLs

After deployment:

```bash
# Get all outputs
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs'

# Get just API URL
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiURL`].OutputValue' \
  --output text

# Get just WebSocket URL
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs[?OutputKey==`WebSocketURL`].OutputValue' \
  --output text
```

## Testing

```bash
# Run all tests
cd infrastructure
./test-api-gateway.sh

# Test specific endpoint
curl $API_URL/samples

# Test WebSocket (requires wscat)
npm install -g wscat
wscat -c "$WS_URL?sessionId=test-123"
```

## Common Issues

### CORS Errors
- Ensure frontend origin is allowed
- Check preflight OPTIONS requests
- Verify headers are included in CORS config

### WebSocket Connection Fails
- Check URL format (wss:// not ws://)
- Verify sessionId query parameter
- Check CloudWatch logs for errors

### 400 Bad Request
- Validate request body matches schema
- Check required fields are present
- Verify Content-Type header

### 403 Forbidden
- Check IAM permissions
- Verify API Gateway resource policy
- Check Lambda execution role

## Monitoring

### CloudWatch Logs
```bash
# REST API logs
aws logs tail /aws/apigateway/frankenstein-seance --follow

# WebSocket logs
aws logs tail /aws/apigateway/frankenstein-seance-websocket --follow

# Lambda logs
aws logs tail /aws/lambda/FrankensteinStack-Orchestrator --follow
```

### Metrics
View in CloudWatch Console:
- API Gateway → APIs → Frankenstein Seance API → Metrics
- API Gateway → APIs → Frankenstein Seance WebSocket API → Metrics

## Rate Limits

- REST API: AWS default (10,000 req/s)
- WebSocket: 1,000 req/s, burst 500
- Lambda: 1,000 concurrent executions

## Support

- Full documentation: `API-GATEWAY-SETUP.md`
- Test script: `test-api-gateway.sh`
- CDK code: `lib/frankenstein-stack.ts`
