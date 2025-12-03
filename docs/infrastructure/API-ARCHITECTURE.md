# API Gateway Architecture Diagram

## Complete System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Frontend (React SPA)                        │
│                    Hosted on S3 + CloudFront                        │
└─────────────────────────────────────────────────────────────────────┘
                    │                              │
                    │ HTTPS                        │ WSS
                    ↓                              ↓
    ┌───────────────────────────┐    ┌───────────────────────────┐
    │   REST API Gateway        │    │   WebSocket API Gateway   │
    │   (API Gateway v1)        │    │   (API Gateway v2)        │
    └───────────────────────────┘    └───────────────────────────┘
                    │                              │
        ┌───────────┴───────────┐                 │
        │                       │                 │
        ↓                       ↓                 ↓
┌──────────────┐    ┌──────────────────┐    ┌──────────────┐
│   Upload     │    │   Orchestrator   │    │  WebSocket   │
│   Handler    │    │   Lambda         │    │  Handlers    │
│   Lambda     │    │   (in VPC)       │    │  (3 Lambdas) │
└──────────────┘    └──────────────────┘    └──────────────┘
        │                   │                      │
        ↓                   ↓                      ↓
┌──────────────┐    ┌──────────────────┐    ┌──────────────┐
│   S3 Bucket  │    │   AWS Bedrock    │    │  DynamoDB    │
│   (Code)     │    │   (Claude AI)    │    │  Connections │
└──────────────┘    └──────────────────┘    └──────────────┘
                            │
                            ↓
                    ┌──────────────────────────────────────┐
                    │     VPC - Private Subnets            │
                    │  ┌────────────────────────────────┐  │
                    │  │  Internal Application LB       │  │
                    │  │  (polyglot.local namespace)    │  │
                    │  └────────────────────────────────┘  │
                    │           │         │         │       │
                    │           ↓         ↓         ↓       │
                    │  ┌─────────┐ ┌─────────┐ ┌─────────┐│
                    │  │ Python  │ │ Node.js │ │  Rust   ││
                    │  │ Service │ │ Service │ │ Service ││
                    │  │ :8001   │ │ :8002   │ │ :8003   ││
                    │  │ Fargate │ │ Fargate │ │ Fargate ││
                    │  └─────────┘ └─────────┘ └─────────┘│
                    │  AWS Cloud Map Service Discovery     │
                    └──────────────────────────────────────┘
```

## REST API Flow

```
User Action: Upload Code
│
├─→ POST /upload
│   ├─ Request Validation (JSON Schema)
│   ├─ CORS Check
│   └─→ Upload Handler Lambda
│       ├─ Validate file
│       ├─ Upload to S3
│       └─ Return file metadata
│
├─→ POST /analyze
│   ├─ Request Validation
│   ├─ Session ID Check
│   └─→ Orchestrator Lambda
│       ├─ Retrieve code from S3
│       ├─ Call Bedrock for analysis
│       ├─ Call polyglot services
│       ├─ Stream results via WebSocket
│       └─ Store in database
│
├─→ GET /history
│   ├─ Session ID Check
│   └─→ History Handler Lambda
│       ├─ Query database
│       └─ Return analysis list
│
└─→ GET /samples
    └─→ History Handler Lambda
        ├─ Query sample codes
        └─ Return sample list
```

## WebSocket Flow

```
User Action: Connect to WebSocket
│
├─→ wss://api-url/prod?sessionId=xxx
│   │
│   ├─→ $connect Route
│   │   └─→ Connect Handler Lambda
│   │       ├─ Extract connectionId
│   │       ├─ Extract sessionId
│   │       ├─ Store in DynamoDB
│   │       │   {
│   │       │     connectionId: "abc123",
│   │       │     sessionId: "user-session",
│   │       │     connectedAt: "2024-11-25T10:00:00Z",
│   │       │     ttl: 1732536000
│   │       │   }
│   │       └─ Return 200 OK
│   │
│   ├─→ Analysis in Progress
│   │   │
│   │   ├─ Orchestrator Lambda sends messages:
│   │   │   │
│   │   │   ├─→ Progress Update
│   │   │   │   { type: "progress", data: {...} }
│   │   │   │
│   │   │   ├─→ Persona Response 1
│   │   │   │   { type: "persona_response", data: {...} }
│   │   │   │
│   │   │   ├─→ Persona Response 2
│   │   │   │   { type: "persona_response", data: {...} }
│   │   │   │
│   │   │   ├─→ Persona Response 3
│   │   │   │   { type: "persona_response", data: {...} }
│   │   │   │
│   │   │   ├─→ Synthesis
│   │   │   │   { type: "synthesis", data: {...} }
│   │   │   │
│   │   │   └─→ Complete
│   │   │       { type: "complete", data: {...} }
│   │   │
│   │   └─ Frontend receives and displays each message
│   │
│   └─→ $disconnect Route
│       └─→ Disconnect Handler Lambda
│           ├─ Extract connectionId
│           ├─ Delete from DynamoDB
│           └─ Return 200 OK
```

## Request Validation Flow

```
POST /upload Request
│
├─→ API Gateway Receives Request
│   │
│   ├─ Check Content-Type: application/json ✓
│   │
│   ├─ Validate against UploadRequestModel
│   │   {
│   │     "filename": "test.py",    ← Required ✓
│   │     "language": "python",     ← Required ✓
│   │     "fileSize": 1024          ← Optional ✓
│   │   }
│   │
│   ├─ All validations pass?
│   │   ├─ YES → Forward to Lambda
│   │   └─ NO  → Return 400 Bad Request
│   │            {
│   │              "message": "Invalid request body"
│   │            }
│   │
│   └─→ Lambda Handler
```

## CORS Flow

```
Browser Preflight Request
│
├─→ OPTIONS /analyze
│   ├─ Origin: http://localhost:3000
│   ├─ Access-Control-Request-Method: POST
│   └─ Access-Control-Request-Headers: Content-Type
│
├─→ API Gateway CORS Configuration
│   ├─ Check Origin: * (all allowed)
│   ├─ Check Method: POST (allowed)
│   └─ Check Headers: Content-Type (allowed)
│
└─→ Response
    ├─ Access-Control-Allow-Origin: *
    ├─ Access-Control-Allow-Methods: GET,POST,DELETE,OPTIONS
    ├─ Access-Control-Allow-Headers: Content-Type,...
    └─ Access-Control-Max-Age: 3600
    
Browser Actual Request
│
├─→ POST /analyze
│   └─ Origin: http://localhost:3000
│
└─→ Response
    └─ Access-Control-Allow-Origin: *
```

## CloudWatch Logging Flow

```
API Request
│
├─→ API Gateway
│   │
│   ├─ Access Log → CloudWatch
│   │   {
│   │     "requestId": "abc-123",
│   │     "ip": "1.2.3.4",
│   │     "requestTime": "25/Nov/2024:10:00:00",
│   │     "httpMethod": "POST",
│   │     "resourcePath": "/analyze",
│   │     "status": 200,
│   │     "responseLength": 1024
│   │   }
│   │
│   └─→ Lambda Execution
│       │
│       └─ Lambda Log → CloudWatch
│           {
│             "timestamp": "2024-11-25T10:00:00Z",
│             "level": "INFO",
│             "message": "Analysis started",
│             "requestId": "abc-123"
│           }
```

## DynamoDB Connection Table Structure

```
┌─────────────────────────────────────────────────────────┐
│              WebSocket Connections Table                │
├─────────────────────────────────────────────────────────┤
│ Partition Key: connectionId (STRING)                    │
│                                                          │
│ Attributes:                                              │
│   - connectionId: "abc123def456"                        │
│   - sessionId: "user-session-uuid"                      │
│   - connectedAt: "2024-11-25T10:00:00Z"                │
│   - ttl: 1732536000 (Unix timestamp)                   │
│                                                          │
│ Global Secondary Index: sessionId-index                 │
│   - Partition Key: sessionId                            │
│   - Projection: ALL                                     │
│                                                          │
│ TTL: Enabled on 'ttl' attribute                        │
│   - Automatic cleanup after 2 hours                     │
└─────────────────────────────────────────────────────────┘
```

## IAM Permissions

```
┌─────────────────────────────────────────────────────────┐
│                  Upload Handler Lambda                  │
├─────────────────────────────────────────────────────────┤
│ Permissions:                                             │
│   - s3:PutObject → Code Bucket                         │
│   - s3:GetObject → Code Bucket                         │
│   - logs:CreateLogGroup                                 │
│   - logs:CreateLogStream                                │
│   - logs:PutLogEvents                                   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                  Orchestrator Lambda                    │
├─────────────────────────────────────────────────────────┤
│ Permissions:                                             │
│   - bedrock:InvokeModel → All models                   │
│   - s3:GetObject → Code Bucket                         │
│   - dynamodb:Query → Connections Table                 │
│   - execute-api:ManageConnections → WebSocket API      │
│   - logs:* → CloudWatch Logs                           │
│   - ec2:CreateNetworkInterface → VPC (for RDS)         │
│   - ec2:DescribeNetworkInterfaces → VPC                │
│   - ec2:DeleteNetworkInterface → VPC                   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│              WebSocket Handler Lambdas                  │
├─────────────────────────────────────────────────────────┤
│ Permissions:                                             │
│   - dynamodb:PutItem → Connections Table               │
│   - dynamodb:DeleteItem → Connections Table            │
│   - logs:* → CloudWatch Logs                           │
└─────────────────────────────────────────────────────────┘
```

## Deployment Architecture

```
Developer Machine
│
├─→ npm run build (TypeScript → JavaScript)
│
├─→ npm run synth (CDK → CloudFormation)
│
└─→ npm run deploy
    │
    ├─→ CloudFormation Stack Creation
    │   │
    │   ├─ VPC
    │   ├─ S3 Buckets
    │   ├─ CloudFront Distribution
    │   ├─ API Gateway (REST)
    │   ├─ API Gateway (WebSocket)
    │   ├─ Lambda Functions
    │   ├─ DynamoDB Table
    │   ├─ CloudWatch Log Groups
    │   └─ IAM Roles & Policies
    │
    └─→ Stack Outputs
        ├─ ApiURL
        ├─ WebSocketURL
        ├─ WebsiteURL
        ├─ CodeBucketName
        └─ ConnectionsTableName
```

## Error Handling Flow

```
Request → API Gateway
│
├─ Validation Error (400)
│   └─ Return immediately with error message
│
├─ Lambda Error (500)
│   ├─ Lambda throws exception
│   ├─ API Gateway catches error
│   ├─ Log to CloudWatch
│   └─ Return 500 with generic message
│
├─ Timeout (504)
│   ├─ Lambda exceeds timeout
│   ├─ API Gateway returns 504
│   └─ Log to CloudWatch
│
└─ Rate Limit (429)
    ├─ Too many requests
    ├─ API Gateway throttles
    └─ Return 429 with Retry-After header
```

## Monitoring Dashboard

```
CloudWatch Dashboard
│
├─ REST API Metrics
│   ├─ Request Count
│   ├─ 4XX Errors
│   ├─ 5XX Errors
│   ├─ Latency (p50, p90, p99)
│   └─ Integration Latency
│
├─ WebSocket Metrics
│   ├─ Connection Count
│   ├─ Message Count
│   ├─ Integration Errors
│   └─ Client Errors
│
├─ Lambda Metrics
│   ├─ Invocations
│   ├─ Duration
│   ├─ Errors
│   ├─ Throttles
│   └─ Concurrent Executions
│
└─ DynamoDB Metrics
    ├─ Read Capacity
    ├─ Write Capacity
    ├─ Throttled Requests
    └─ Item Count
```

## ECS Fargate Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         VPC (Private Subnets)                       │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │              ECS Cluster: frankenstein-polyglot-services    │   │
│  │                                                              │   │
│  │  ┌──────────────────────────────────────────────────────┐  │   │
│  │  │  AWS Cloud Map Namespace: polyglot.local             │  │   │
│  │  │                                                        │  │   │
│  │  │  Service Discovery:                                   │  │   │
│  │  │    - python-service.polyglot.local → 10.0.x.x:8001  │  │   │
│  │  │    - nodejs-service.polyglot.local → 10.0.x.x:8002  │  │   │
│  │  │    - rust-service.polyglot.local   → 10.0.x.x:8003  │  │   │
│  │  └──────────────────────────────────────────────────────┘  │   │
│  │                                                              │   │
│  │  ┌──────────────────────────────────────────────────────┐  │   │
│  │  │  Internal Application Load Balancer                  │  │   │
│  │  │                                                        │  │   │
│  │  │  Listeners:                                           │  │   │
│  │  │    - Port 8001 → Python Target Group                 │  │   │
│  │  │    - Port 8002 → Node.js Target Group                │  │   │
│  │  │    - Port 8003 → Rust Target Group                   │  │   │
│  │  └──────────────────────────────────────────────────────┘  │   │
│  │                                                              │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │   │
│  │  │   Python    │  │   Node.js   │  │    Rust     │        │   │
│  │  │   Service   │  │   Service   │  │   Service   │        │   │
│  │  │             │  │             │  │             │        │   │
│  │  │  FastAPI    │  │  Express    │  │    Axum     │        │   │
│  │  │  Port 8001  │  │  Port 8002  │  │  Port 8003  │        │   │
│  │  │             │  │             │  │             │        │   │
│  │  │  256 CPU    │  │  256 CPU    │  │  256 CPU    │        │   │
│  │  │  512 MB     │  │  512 MB     │  │  512 MB     │        │   │
│  │  │             │  │             │  │             │        │   │
│  │  │  Tasks: 1-3 │  │  Tasks: 1-3 │  │  Tasks: 1-3 │        │   │
│  │  │  (Auto-     │  │  (Auto-     │  │  (Auto-     │        │   │
│  │  │   scaling)  │  │   scaling)  │  │   scaling)  │        │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘        │   │
│  │                                                              │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  Orchestrator Lambda (in VPC) calls services via:                  │
│    http://python-service.polyglot.local:8001/analyze              │
│    http://nodejs-service.polyglot.local:8002/analyze              │
│    http://rust-service.polyglot.local:8003/analyze                │
└─────────────────────────────────────────────────────────────────────┘
```

### ECS Service Communication Flow

```
Orchestrator Lambda
│
├─→ Resolve DNS: python-service.polyglot.local
│   └─→ AWS Cloud Map returns: 10.0.1.45
│
├─→ HTTP Request: http://10.0.1.45:8001/analyze
│   │
│   ├─→ Application Load Balancer
│   │   ├─ Health Check: Target healthy?
│   │   └─→ Forward to Python Fargate Task
│   │
│   └─→ Python Service (FastAPI)
│       ├─ Receive request
│       ├─ Analyze code
│       └─ Return response
│
└─→ Response received by Orchestrator
    └─ Continue with next service or synthesis
```

### Auto Scaling Behavior

```
Service Load Increases
│
├─→ CloudWatch Metrics
│   ├─ CPU Utilization > 70%
│   └─ Memory Utilization > 80%
│
├─→ Auto Scaling Policy Triggered
│   ├─ Current: 1 task
│   ├─ Target: 2 tasks
│   └─ Scale-out cooldown: 60s
│
├─→ ECS Launches New Task
│   ├─ Pull Docker image from ECR
│   ├─ Start container
│   ├─ Register with ALB target group
│   └─ Register with Cloud Map
│
└─→ Load Distributed
    ├─ ALB routes traffic to both tasks
    └─ Service Discovery returns both IPs
```

This architecture provides:
- ✅ Scalable REST API
- ✅ Real-time WebSocket updates
- ✅ Request validation
- ✅ CORS support
- ✅ Comprehensive logging
- ✅ Error handling
- ✅ Security best practices
- ✅ Containerized microservices with auto-scaling
- ✅ Service discovery for seamless communication
- ✅ Internal load balancing for high availability
