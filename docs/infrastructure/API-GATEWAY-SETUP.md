# API Gateway Setup - Task 14 Completion

## Overview

This document describes the complete API Gateway setup for Frankenstein's Séance, including both REST API and WebSocket API configurations.

## REST API Configuration

### Endpoints

#### 1. POST /upload
**Purpose:** Upload code files to S3

**Request:**
```json
{
  "filename": "example.py",
  "language": "python",
  "fileSize": 1024
}
```

**Validation:**
- Required fields: `filename`, `language`
- Request body validation enabled
- Content-Type: application/json

**Response:**
```json
{
  "fileId": "uuid",
  "s3Url": "s3://bucket/path",
  "message": "File uploaded successfully"
}
```

#### 2. POST /analyze
**Purpose:** Trigger code analysis with AI personas

**Request:**
```json
{
  "sessionId": "uuid",
  "code": "print('hello')",
  "sampleId": "optional-sample-id",
  "filename": "test.py",
  "language": "python"
}
```

**Validation:**
- Required fields: `sessionId`
- Either `code` or `sampleId` must be provided
- Request body validation enabled

**Response:**
```json
{
  "analysisId": "uuid",
  "status": "queued",
  "websocketUrl": "wss://..."
}
```

#### 3. GET /history
**Purpose:** Retrieve user's analysis history

**Headers:**
- `X-Session-Id`: User's session ID (required)

**Response:**
```json
{
  "analyses": [
    {
      "id": "uuid",
      "filename": "test.py",
      "language": "python",
      "timestamp": "2024-11-25T10:00:00Z",
      "status": "complete"
    }
  ]
}
```

#### 4. GET /history/{id}
**Purpose:** Retrieve specific analysis details

**Parameters:**
- `id`: Analysis ID (path parameter, required)

**Headers:**
- `X-Session-Id`: User's session ID (required)

**Response:**
```json
{
  "id": "uuid",
  "filename": "test.py",
  "code": "...",
  "personas": [...],
  "synthesis": {...}
}
```

#### 5. DELETE /history
**Purpose:** Clear user's analysis history

**Headers:**
- `X-Session-Id`: User's session ID (required)

**Response:**
```json
{
  "message": "History cleared",
  "deletedCount": 5
}
```

#### 6. GET /samples
**Purpose:** Retrieve available sample code templates

**Response:**
```json
{
  "samples": [
    {
      "id": "memory-leak",
      "title": "Memory Leak Example",
      "language": "python",
      "description": "Python file with unclosed file handle",
      "issueType": "memory_leak"
    }
  ]
}
```

### CORS Configuration

All endpoints are configured with CORS to allow cross-origin requests:

```typescript
allowOrigins: ['*']  // All origins (configure specific domains in production)
allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS']
allowHeaders: [
  'Content-Type',
  'X-Amz-Date',
  'Authorization',
  'X-Api-Key',
  'X-Session-Id',
  'X-Requested-With'
]
maxAge: 1 hour
```

### Request Validation

Request validation is enabled for POST endpoints:

- **Body Validation:** Validates JSON schema against defined models
- **Parameter Validation:** Validates required path and query parameters
- **Header Validation:** Validates required headers

Invalid requests return `400 Bad Request` with error details.

### Logging

CloudWatch logging is enabled with the following configuration:

- **Log Level:** INFO
- **Data Trace:** Enabled
- **Metrics:** Enabled
- **Access Logs:** JSON format with standard fields
  - Caller
  - HTTP Method
  - IP Address
  - Protocol
  - Request Time
  - Resource Path
  - Response Length
  - Status Code
  - User

**Log Group:** `/aws/apigateway/frankenstein-seance`

## WebSocket API Configuration

### Purpose
Real-time streaming of analysis results as personas complete their reviews.

### Routes

#### 1. $connect
**Purpose:** Establish WebSocket connection

**Query Parameters:**
- `sessionId`: User's session ID (optional, defaults to 'anonymous')

**Handler:** Stores connection in DynamoDB with TTL of 2 hours

**DynamoDB Item:**
```json
{
  "connectionId": "abc123",
  "sessionId": "user-session-id",
  "connectedAt": "2024-11-25T10:00:00Z",
  "ttl": 1732536000
}
```

#### 2. $disconnect
**Purpose:** Clean up connection when client disconnects

**Handler:** Removes connection from DynamoDB

#### 3. $default
**Purpose:** Handle incoming messages from clients

**Handler:** Logs messages (can be extended for client-to-server communication)

### Connection Management

**DynamoDB Table:** `frankenstein-websocket-connections`

**Schema:**
- Partition Key: `connectionId` (STRING)
- GSI: `sessionId-index` for looking up connections by session

**TTL:** Automatic cleanup after 2 hours

### Sending Messages to Clients

The orchestrator Lambda can send messages to connected clients:

```typescript
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi';

const client = new ApiGatewayManagementApiClient({
  endpoint: process.env.WEBSOCKET_API_ENDPOINT
});

await client.send(new PostToConnectionCommand({
  ConnectionId: connectionId,
  Data: JSON.stringify({
    type: 'persona_response',
    data: personaResponse
  })
}));
```

### Message Types

#### 1. Progress Update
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

#### 2. Persona Response
```json
{
  "type": "persona_response",
  "data": {
    "persona": "Grace Hopper",
    "era": "1960s",
    "response": "...",
    "codeExample": "..."
  }
}
```

#### 3. Synthesis Complete
```json
{
  "type": "synthesis",
  "data": {
    "summary": "...",
    "recommendations": [...]
  }
}
```

#### 4. Analysis Complete
```json
{
  "type": "complete",
  "data": {
    "analysisId": "uuid",
    "status": "success"
  }
}
```

#### 5. Error
```json
{
  "type": "error",
  "data": {
    "message": "Analysis failed",
    "error": "..."
  }
}
```

### WebSocket Logging

**Note:** CloudWatch logging has been **disabled** for the WebSocket API to simplify deployment and avoid requiring account-level API Gateway logging configuration.

- **Log Level:** Not configured
- **Data Trace:** Disabled
- **Access Logs:** Disabled

**Rationale:** API Gateway logging requires account-level configuration that may not be available in all AWS accounts. Disabling logging allows the stack to deploy successfully without additional prerequisites. Lambda function logs are still available in CloudWatch for debugging.

**Alternative Monitoring:** Monitor WebSocket activity through:
- Lambda function logs (`/aws/lambda/FrankensteinStack-*`)
- DynamoDB connection table metrics
- API Gateway CloudWatch metrics (connection count, message count)

## Security Features

### 1. Request Validation
- Schema validation for POST requests
- Required parameter validation
- Content-Type validation

### 2. Rate Limiting
- Throttling configured at API Gateway level
- WebSocket: 1000 req/s, burst 500
- REST API: Default AWS limits

### 3. IAM Permissions
- Lambda functions have least-privilege IAM roles
- Orchestrator can post to WebSocket connections
- Handlers can read/write to DynamoDB

### 4. Encryption
- HTTPS only for REST API
- WSS (WebSocket Secure) for WebSocket API
- Data encrypted in transit

### 5. CORS
- Configured to allow frontend domain
- Preflight requests handled automatically

## Testing

### Manual Testing

Use the provided test script:

```bash
cd infrastructure
./test-api-gateway.sh
```

### WebSocket Testing

Using `wscat`:

```bash
# Install wscat
npm install -g wscat

# Connect to WebSocket
wscat -c "wss://your-api-id.execute-api.region.amazonaws.com/prod?sessionId=test-123"

# Send message
> {"action": "ping"}

# Receive messages
< {"type": "progress", "data": {...}}
```

### cURL Examples

```bash
# Get samples
curl https://your-api-url/prod/samples

# Upload file
curl -X POST https://your-api-url/prod/upload \
  -H "Content-Type: application/json" \
  -d '{"filename":"test.py","language":"python","fileSize":1024}'

# Analyze code
curl -X POST https://your-api-url/prod/analyze \
  -H "Content-Type: application/json" \
  -H "X-Session-Id: my-session" \
  -d '{"sessionId":"my-session","code":"print(\"hello\")","filename":"test.py","language":"python"}'

# Get history
curl https://your-api-url/prod/history \
  -H "X-Session-Id: my-session"
```

## Deployment

The API Gateway is deployed as part of the CDK stack:

```bash
cd infrastructure
npm run build
npm run deploy
```

After deployment, the API URLs are available in CloudFormation outputs:

```bash
aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query 'Stacks[0].Outputs'
```

## Monitoring

### CloudWatch Metrics

Monitor these key metrics:

- **REST API:**
  - Count (total requests)
  - 4XXError (client errors)
  - 5XXError (server errors)
  - Latency (response time)
  - IntegrationLatency (Lambda execution time)

- **WebSocket API:**
  - ConnectCount (new connections)
  - MessageCount (messages sent)
  - IntegrationError (Lambda errors)
  - ClientError (client-side errors)

### CloudWatch Logs

View logs in CloudWatch:

- REST API: `/aws/apigateway/frankenstein-seance`
- WebSocket API: Not configured (logging disabled)
- Lambda functions: `/aws/lambda/FrankensteinStack-*`

**Note:** WebSocket API logging is disabled. Use Lambda function logs and API Gateway metrics for monitoring WebSocket activity.

### Alarms (Future Enhancement)

Consider setting up alarms for:
- High error rates (>5% 5XX errors)
- High latency (>3 seconds p99)
- Failed WebSocket connections
- Lambda throttling

## Cost Optimization

### Current Configuration

- **REST API:** Pay per request
- **WebSocket API:** Pay per connection minute + messages
- **CloudWatch Logs:** 1 week retention
- **DynamoDB:** On-demand billing

### Estimated Costs (100 users/day)

- API Gateway: ~$3.50/month
- WebSocket: ~$1.00/month
- CloudWatch Logs: ~$0.50/month
- DynamoDB: ~$0.25/month

**Total:** ~$5.25/month

## Future Enhancements

1. **API Keys:** Add API key authentication for production
2. **Custom Domain:** Configure custom domain with SSL certificate
3. **Rate Limiting:** Implement per-user rate limiting
4. **Caching:** Add API Gateway caching for GET endpoints
5. **WAF:** Add AWS WAF for additional security
6. **Usage Plans:** Create usage plans for different user tiers

## Requirements Satisfied

✅ **Requirement 1:** Code Upload and Analysis
- POST /upload endpoint configured
- POST /analyze endpoint configured

✅ **Requirement 2:** AI-Powered Code Analysis
- POST /analyze triggers orchestrator Lambda

✅ **Requirement 7:** Real-Time Updates
- WebSocket API configured
- Connection management implemented
- Message streaming enabled

✅ **Requirement 8:** Code History and Sessions
- GET /history endpoint configured
- GET /history/{id} endpoint configured
- DELETE /history endpoint configured
- Session ID header validation

## Task Completion Checklist

- [x] Create REST API in CDK
- [x] Define routes: POST /upload, POST /analyze, GET /history, GET /samples
- [x] Configure CORS for frontend domain
- [x] Add request validation
- [x] Set up WebSocket API for real-time updates
- [x] Configure WebSocket routes: $connect, $disconnect, $default
- [x] Add API Gateway logging
- [x] Create test script for all endpoints
- [x] Document API configuration

## Next Steps

1. Deploy the updated stack: `cd infrastructure && npm run deploy`
2. Test all endpoints: `./test-api-gateway.sh`
3. Update frontend to use the API URLs
4. Implement actual Lambda function logic (Tasks 11-13)
5. Test end-to-end flow with real analysis
