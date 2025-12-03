# WebSocket Handler

Lambda functions for managing WebSocket connections in Frankenstein's Séance.

## Overview

This service handles WebSocket connection lifecycle:
- **$connect**: Establishes new WebSocket connection and stores in DynamoDB
- **$disconnect**: Cleans up connection when client disconnects
- **$default**: Handles incoming messages (ping/pong, keep-alive)

## Architecture

```
Client WebSocket
    ↓
API Gateway WebSocket API
    ↓
Lambda Handlers ($connect, $disconnect, $default)
    ↓
DynamoDB (connections table)
```

## Connection Storage

Connections are stored in DynamoDB with:
- `connectionId` (partition key): Unique WebSocket connection ID
- `sessionId` (GSI): User session ID for looking up all connections for a session
- `connectedAt`: Timestamp of connection
- `ttl`: Time-to-live for automatic cleanup (2 hours)

## Message Flow

### Connection
1. Client connects with `?sessionId=xxx` query parameter
2. Lambda stores connection in DynamoDB
3. Returns 200 OK

### Disconnection
1. Client disconnects (or connection times out)
2. Lambda removes connection from DynamoDB
3. Returns 200 OK

### Messages
- **ping**: Keep-alive message, updates TTL
- Other messages are logged but not processed

## Real-Time Updates

The orchestrator Lambda uses the connections table to find active connections for a session and sends updates via API Gateway Management API:

```typescript
// In orchestrator
const connections = await getConnectionsBySession(sessionId);
for (const conn of connections) {
  await apiGatewayManagementApi.postToConnection({
    ConnectionId: conn.connectionId,
    Data: JSON.stringify(message)
  });
}
```

## Environment Variables

- `CONNECTIONS_TABLE`: DynamoDB table name for storing connections

## Dependencies

### Production Dependencies
- `@aws-sdk/client-dynamodb` (^3.450.0) - DynamoDB client for connection storage
- `@aws-sdk/lib-dynamodb` (^3.450.0) - DynamoDB document client utilities
- `@aws-sdk/client-apigatewaymanagementapi` (^3.450.0) - Send messages to WebSocket clients

### Development Dependencies
- `typescript` (^5.3.3) - TypeScript compiler
- `@types/aws-lambda` (^8.10.130) - Lambda event type definitions
- `@types/node` (^20.10.6) - Node.js type definitions
- `jest` (^29.7.0) - Testing framework
- `ts-jest` (^29.1.1) - TypeScript Jest transformer
- `eslint` (^8.56.0) - Code linting
- `@typescript-eslint/eslint-plugin` (^6.17.0) - TypeScript ESLint rules
- `@typescript-eslint/parser` (^6.17.0) - TypeScript parser for ESLint

## Development

```bash
# Install dependencies
npm install

# Build TypeScript to JavaScript
npm run build

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Lint code
npm run lint
```

## Deployment

Deployed via AWS CDK as part of the main infrastructure stack.

## Testing

Run tests with:
```bash
npm test
```

Tests cover:
- Connection handling
- Disconnection handling
- Message processing
- Error scenarios
