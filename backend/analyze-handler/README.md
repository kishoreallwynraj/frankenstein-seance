# Analyze Handler

API handler Lambda function that accepts analysis requests and publishes them to SNS for asynchronous processing.

## Overview

This Lambda function serves as the entry point for code analysis requests. Instead of performing the analysis synchronously (which would hit API Gateway's 29-second timeout), it:

1. Validates the incoming request
2. Publishes the request to an SNS topic
3. Sends an initial WebSocket message (`analysis_queued`)
4. Returns a 202 Accepted response immediately

The actual analysis is performed asynchronously by the orchestrator Lambda, which is triggered by the SNS topic.

## Architecture

```
Client → API Gateway → Analyze Handler → SNS Topic → Orchestrator Lambda
                              ↓
                         WebSocket API
                              ↓
                           Client
```

## Request Format

```json
{
  "sessionId": "uuid",
  "filename": "example.py",
  "language": "python",
  "code": "print('hello')",
  "sampleId": "optional-sample-id"
}
```

## Response Format

### Success (202 Accepted)

```json
{
  "status": "queued",
  "sessionId": "uuid",
  "message": "Analysis queued for processing",
  "websocketUrl": "wss://xxx.execute-api.region.amazonaws.com/prod?sessionId=uuid"
}
```

### Error (400/500)

```json
{
  "error": "Error message",
  "message": "Detailed error description"
}
```

## Environment Variables

- `SNS_TOPIC_ARN` - ARN of the SNS topic for analysis requests
- `WEBSOCKET_API_ENDPOINT` - WebSocket API endpoint for real-time updates
- `CONNECTIONS_TABLE` - DynamoDB table name for WebSocket connections

## WebSocket Messages

### analysis_queued

Sent immediately when the analysis is queued:

```json
{
  "type": "analysis_queued",
  "data": {
    "message": "Analysis queued for processing",
    "sessionId": "uuid"
  }
}
```

### error

Sent if SNS publish fails:

```json
{
  "type": "error",
  "data": {
    "error": "Failed to queue analysis",
    "message": "Error details"
  }
}
```

## Development

### Build

```bash
npm install
npm run build
```

### Test

```bash
npm test
```

### Deploy

This Lambda is deployed as part of the CDK stack. See `infrastructure/lib/frankenstein-stack.ts`.

## Error Handling

- **Missing required fields**: Returns 400 Bad Request
- **SNS publish failure**: Returns 500 Internal Server Error and sends error via WebSocket
- **WebSocket send failure**: Logs warning but doesn't fail the request (client may not be connected yet)

## Requirements

Implements requirements from `.kiro/specs/async-analysis/requirements.md`:

- **1.1**: Returns 202 Accepted within 1 second
- **1.2**: Includes sessionId in response
- **1.3**: Queues analysis for async processing
- **2.1**: Publishes to SNS topic
