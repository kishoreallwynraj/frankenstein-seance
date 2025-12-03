# Frankenstein's Séance - Architecture Diagrams

## High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         FRANKENSTEIN'S SÉANCE                            │
│                    Polyglot Code Analysis Platform                       │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND LAYER                              │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │              CloudFront CDN + S3 Static Website                 │    │
│  │                                                                 │    │
│  │  ┌──────────────────────────────────────────────────────────┐ │    │
│  │  │           React 18 Shell Application                     │ │    │
│  │  │                                                          │ │    │
│  │  │  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐ │ │    │
│  │  │  │ Vue Header  │  │   Svelte     │  │    Angular     │ │ │    │
│  │  │  │ (Theme/Nav) │  │   Uploader   │  │    Personas    │ │ │    │
│  │  │  └─────────────┘  └──────────────┘  └────────────────┘ │ │    │
│  │  │                                                          │ │    │
│  │  │  ┌─────────────────────────────────────────────────┐   │ │    │
│  │  │  │        Solid.js Results Panel                    │   │ │    │
│  │  │  └─────────────────────────────────────────────────┘   │ │    │
│  │  └──────────────────────────────────────────────────────────┘ │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                          │
└──────────────────────────┬───────────────────────┬───────────────────────┘
                           │                       │
                           │ REST API              │ WebSocket
                           ▼                       ▼

┌─────────────────────────────────────────────────────────────────────────┐
│                              API LAYER                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────────────────┐         ┌──────────────────────────┐     │
│  │   REST API Gateway       │         │  WebSocket API Gateway   │     │
│  │                          │         │                          │     │
│  │  POST /analyze           │         │  $connect                │     │
│  │  POST /upload            │         │  $disconnect             │     │
│  │  GET  /samples           │         │  $default                │     │
│  │  GET  /history           │         │                          │     │
│  └──────────┬───────────────┘         └──────────┬───────────────┘     │
│             │                                     │                     │
└─────────────┼─────────────────────────────────────┼─────────────────────┘
              │                                     │
              ▼                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          LAMBDA FUNCTIONS                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │   Analyze    │  │    Upload    │  │   Samples    │  │  History   │ │
│  │   Handler    │  │   Handler    │  │   Handler    │  │  Handler   │ │
│  │              │  │              │  │              │  │            │ │
│  │  - Validate  │  │  - S3 Upload │  │  - Query DB  │  │ - Query DB │ │
│  │  - Create    │  │  - Metadata  │  │  - Return    │  │ - Return   │ │
│  │    Record    │  │              │  │    Samples   │  │   History  │ │
│  │  - Publish   │  │              │  │              │  │            │ │
│  │    to SNS    │  │              │  │              │  │            │ │
│  └──────┬───────┘  └──────────────┘  └──────────────┘  └────────────┘ │
│         │                                                               │
│         │                                                               │
│         ▼                                                               │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    SNS Topic (Analysis Queue)                     │  │
│  │                                                                   │  │
│  │  ┌─────────────────────┐         ┌──────────────────────────┐   │  │
│  │  │  Analysis Topic     │────────>│  Dead Letter Queue (SQS) │   │  │
│  │  │  (Async Trigger)    │         │  (Failed Analyses)       │   │  │
│  │  └──────────┬──────────┘         └──────────────────────────┘   │  │
│  └─────────────┼──────────────────────────────────────────────────────┘  │
│                │                                                         │
│                ▼                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │              ORCHESTRATOR LAMBDA (Main Engine)                    │  │
│  │                                                                   │  │
│  │  - Persona Generation (5 legendary programmers)                  │  │
│  │  - Polyglot Service Coordination                                 │  │
│  │  - WebSocket Progress Updates                                    │  │
│  │  - Database Persistence                                          │  │
│  │  - Final Synthesis                                               │  │
│  │                                                                   │  │
│  │  Timeout: 15 minutes | Memory: 2048 MB                           │  │
│  └──────┬────────────────┬──────────────────┬────────────────────────┘  │
│         │                │                  │                           │
└─────────┼────────────────┼──────────────────┼───────────────────────────┘
          │                │                  │
          │                │                  │
          ▼                ▼                  ▼

┌──────────────────┐  ┌─────────────────────────────────────┐  ┌──────────┐
│  Amazon Bedrock  │  │     ECS Fargate Polyglot Services   │  │   RDS    │
│  Claude 3 Sonnet │  │                                     │  │PostgreSQL│
│                  │  │  ┌──────────────────────────────┐   │  │          │
│  Personas:       │  │  │  Application Load Balancer   │   │  │ Tables:  │
│  - Grace Hopper  │  │  └────────┬─────────────────────┘   │  │ sessions │
│  - Dennis Ritchie│  │           │                         │  │ analyses │
│  - Bjarne S.     │  │           ▼                         │  │ samples  │
│  - Guido v.R.    │  │  ┌────────────────────────────┐    │  │ ws_conns │
│  - Graydon Hoare │  │  │  Python Service :8001      │    │  │          │
│                  │  │  │  FastAPI + AST Parser      │    │  │ Secrets  │
│  Synthesis:      │  │  │  - Python analysis         │    │  │ Manager  │
│  - Final verdict │  │  └────────────────────────────┘    │  │ (DB cred)│
│  - Recommendations│  │                                    │  │          │
└──────────────────┘  │  ┌────────────────────────────┐    │  └──────────┘
                      │  │  Node.js Service :8002     │    │
                      │  │  Express + Babel/ESLint    │    │
                      │  │  - JavaScript analysis     │    │
                      │  └────────────────────────────┘    │
                      │                                    │
                      │  ┌────────────────────────────┐    │
                      │  │  Rust Service :8003        │    │
                      │  │  Axum + Syn Parser         │    │
                      │  │  - Rust analysis           │    │
                      │  └────────────────────────────┘    │
                      └─────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                    MONITORING & OBSERVABILITY                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────┐   │
│  │  CloudWatch Logs │  │  CloudWatch      │  │  X-Ray Tracing     │   │
│  │                  │  │  Metrics/Alarms  │  │                    │   │
│  │  - Lambda logs   │  │                  │  │  - Request flows   │   │
│  │  - ECS logs      │  │  - Error rates   │  │  - Performance     │   │
│  │  - API Gateway   │  │  - Duration      │  │  - Bottlenecks     │   │
│  │                  │  │  - DLQ depth     │  │                    │   │
│  └──────────────────┘  └──────────────────┘  └────────────────────┘   │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Component Interaction Sequence

### Analysis Request Flow

```
User          Frontend       API GW      Analyze     SNS        Orchestrator    Bedrock    Polyglot    WebSocket    Database
 │               │             │         Handler     Topic                                  Services    Handler
 │               │             │            │          │            │              │           │           │           │
 │─Upload Code──>│             │            │          │            │              │           │           │           │
 │               │             │            │          │            │              │           │           │           │
 │               │─POST────────>│           │          │            │              │           │           │           │
 │               │  /analyze   │           │          │            │              │           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │─Invoke────>│          │            │              │           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │─Create───┼───────────────────────────────────────────────────────────────>│
 │               │             │           │  Record  │            │              │           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │─Publish──>│           │              │           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │<──200─────┤          │            │              │           │           │           │
 │               │             │  {id}     │          │            │              │           │           │           │
 │               │<────────────┤           │          │            │              │           │           │           │
 │<──Analysis ID─┤             │           │          │            │              │           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │─Connect WS────┼─────────────┼───────────┼──────────┼────────────┼──────────────┼───────────┼──────────>│           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │─Trigger────>│              │           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Get Analysis─┼───────────┼───────────┼──────────>│
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │<─────────────┼───────────┼───────────┼───────────┤
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Send Update──┼───────────┼──────────>│           │
 │<──analysis_started──────────┼───────────┼──────────┼────────────┼──────────────┼───────────┼───────────┤           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Generate─────>│           │           │           │
 │               │             │           │          │            │  Persona 1    │           │           │           │
 │               │             │           │          │            │<──────────────┤           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Send Update──┼───────────┼──────────>│           │
 │<──persona_response (1)──────┼───────────┼──────────┼────────────┼──────────────┼───────────┼───────────┤           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Generate─────>│           │           │           │
 │               │             │           │          │            │  Persona 2-5  │           │           │           │
 │               │             │           │          │            │<──────────────┤           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │<──persona_response (2-5)────┼───────────┼──────────┼────────────┼──────────────┼───────────┼───────────┤           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Analyze──────┼───────────>│           │           │
 │               │             │           │          │            │  (Python)     │           │           │           │
 │               │             │           │          │            │<─────────────┼───────────┤           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Send Update──┼───────────┼──────────>│           │
 │<──polyglot_insight──────────┼───────────┼──────────┼────────────┼──────────────┼───────────┼───────────┤           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Analyze──────┼───────────>│           │           │
 │               │             │           │          │            │  (Node/Rust)  │           │           │           │
 │               │             │           │          │            │<─────────────┼───────────┤           │           │
 │               │             │           │          │            │              │           │           │           │
 │<──polyglot_insight (x2)─────┼───────────┼──────────┼────────────┼──────────────┼───────────┼───────────┤           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Synthesize───>│           │           │           │
 │               │             │           │          │            │<──────────────┤           │           │           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Send Update──┼───────────┼──────────>│           │
 │<──synthesis_complete────────┼───────────┼──────────┼────────────┼──────────────┼───────────┼───────────┤           │
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Save Results─┼───────────┼───────────┼──────────>│
 │               │             │           │          │            │              │           │           │           │
 │               │             │           │          │            │─Send Update──┼───────────┼──────────>│           │
 │<──analysis_complete─────────┼───────────┼──────────┼────────────┼──────────────┼───────────┼───────────┤           │
 │               │             │           │          │            │              │           │           │           │
 │─Disconnect WS─┼─────────────┼───────────┼──────────┼────────────┼──────────────┼───────────┼──────────>│           │
 │               │             │           │          │            │              │           │           │           │
```

## Network Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              AWS CLOUD                                   │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                         PUBLIC SUBNET                               │ │
│  │                                                                     │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐ │ │
│  │  │  CloudFront  │  │  API Gateway │  │  Application Load        │ │ │
│  │  │  Distribution│  │  (REST + WS) │  │  Balancer                │ │ │
│  │  └──────────────┘  └──────────────┘  └──────────┬───────────────┘ │ │
│  │                                                  │                 │ │
│  └──────────────────────────────────────────────────┼─────────────────┘ │
│                                                     │                   │
│  ┌──────────────────────────────────────────────────┼─────────────────┐ │
│  │                      PRIVATE SUBNET              │                 │ │
│  │                                                  │                 │ │
│  │  ┌────────────────────────────────────────────┐ │                 │ │
│  │  │         ECS Fargate Tasks                  │ │                 │ │
│  │  │  ┌──────────┐  ┌──────────┐  ┌──────────┐ │ │                 │ │
│  │  │  │  Python  │  │  Node.js │  │   Rust   │<─┘                 │ │
│  │  │  │  Service │  │  Service │  │  Service │                    │ │
│  │  │  └──────────┘  └──────────┘  └──────────┘                    │ │
│  │  └────────────────────────────────────────────┘                  │ │
│  │                                                                   │ │
│  │  ┌────────────────────────────────────────────┐                  │ │
│  │  │         RDS PostgreSQL                     │                  │ │
│  │  │  ┌──────────────────────────────────────┐  │                  │ │
│  │  │  │  Primary Instance (db.t4g.micro)     │  │                  │ │
│  │  │  └──────────────────────────────────────┘  │                  │ │
│  │  └────────────────────────────────────────────┘                  │ │
│  │                                                                   │ │
│  │  ┌────────────────────────────────────────────┐                  │ │
│  │  │         NAT Gateway                        │                  │ │
│  │  │  (Outbound internet for ECS/RDS)          │                  │ │
│  │  └────────────────────────────────────────────┘                  │ │
│  │                                                                   │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                      MANAGED SERVICES                               │ │
│  │                                                                     │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐ │ │
│  │  │   Lambda     │  │  S3 Buckets  │  │  Secrets Manager         │ │ │
│  │  │  Functions   │  │  - Website   │  │  - DB Credentials        │ │ │
│  │  │  (VPC + Non) │  │  - Uploads   │  │                          │ │ │
│  │  └──────────────┘  └──────────────┘  └──────────────────────────┘ │ │
│  │                                                                     │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐ │ │
│  │  │   SNS/SQS    │  │  CloudWatch  │  │  Amazon Bedrock          │ │ │
│  │  │  - Topic     │  │  - Logs      │  │  - Claude 3 Sonnet       │ │ │
│  │  │  - DLQ       │  │  - Metrics   │  │                          │ │ │
│  │  └──────────────┘  └──────────────┘  └──────────────────────────┘ │ │
│  │                                                                     │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         DATA FLOW OVERVIEW                                │
└──────────────────────────────────────────────────────────────────────────┘

1. CODE SUBMISSION
   User → CloudFront → React App → API Gateway → Analyze Handler
                                                       │
                                                       ▼
                                                   RDS (Create Record)
                                                       │
                                                       ▼
                                                   SNS Topic

2. ASYNC PROCESSING
   SNS Topic → Orchestrator Lambda
                     │
                     ├──> Bedrock (5x Persona Generation)
                     │         │
                     │         └──> WebSocket Handler → User
                     │
                     ├──> ALB → Python Service
                     │         │
                     │         └──> WebSocket Handler → User
                     │
                     ├──> ALB → Node.js Service
                     │         │
                     │         └──> WebSocket Handler → User
                     │
                     ├──> ALB → Rust Service
                     │         │
                     │         └──> WebSocket Handler → User
                     │
                     ├──> Bedrock (Synthesis)
                     │         │
                     │         └──> WebSocket Handler → User
                     │
                     └──> RDS (Save Results)
                           │
                           └──> WebSocket Handler → User (Complete)

3. HISTORY RETRIEVAL
   User → CloudFront → React App → API Gateway → History Handler
                                                       │
                                                       ▼
                                                   RDS (Query)
                                                       │
                                                       ▼
                                                   User (Results)
```

## Security Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         SECURITY LAYERS                                   │
└──────────────────────────────────────────────────────────────────────────┘

LAYER 1: EDGE SECURITY
├─ CloudFront
│  ├─ HTTPS/TLS 1.2+
│  ├─ WAF (Optional)
│  └─ DDoS Protection (Shield)

LAYER 2: API SECURITY
├─ API Gateway
│  ├─ IAM Authorization
│  ├─ Request Validation
│  ├─ Rate Limiting
│  └─ CORS Configuration

LAYER 3: COMPUTE SECURITY
├─ Lambda Functions
│  ├─ IAM Execution Roles (Least Privilege)
│  ├─ Environment Variable Encryption
│  └─ VPC Configuration (where needed)
│
├─ ECS Fargate
│  ├─ Task Execution Roles
│  ├─ Security Groups (Port restrictions)
│  └─ Private Subnet Deployment

LAYER 4: DATA SECURITY
├─ RDS PostgreSQL
│  ├─ Encryption at Rest (KMS)
│  ├─ Encryption in Transit (SSL)
│  ├─ Private Subnet Only
│  ├─ Security Group (Lambda/ECS only)
│  └─ Automated Backups
│
├─ S3 Buckets
│  ├─ Bucket Encryption
│  ├─ Versioning
│  ├─ Lifecycle Policies
│  └─ Access Logging
│
└─ Secrets Manager
   ├─ Automatic Rotation
   ├─ Encryption at Rest
   └─ IAM-based Access

LAYER 5: NETWORK SECURITY
├─ VPC
│  ├─ Public Subnets (ALB, NAT Gateway)
│  ├─ Private Subnets (ECS, RDS)
│  ├─ Network ACLs
│  └─ Security Groups
│
└─ NAT Gateway
   └─ Outbound Internet (ECS/RDS updates)

LAYER 6: MONITORING & COMPLIANCE
├─ CloudWatch Logs
│  └─ All service logs retained
│
├─ CloudTrail
│  └─ API call auditing
│
└─ X-Ray
   └─ Request tracing
```

## Deployment Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                      DEPLOYMENT PIPELINE                                  │
└──────────────────────────────────────────────────────────────────────────┘

INFRASTRUCTURE (AWS CDK)
├─ infrastructure/
│  ├─ bin/app.ts (Entry point)
│  ├─ lib/frankenstein-stack.ts (Main stack)
│  └─ cdk.json (Configuration)
│
└─ Deployment Steps:
   1. npm install
   2. npm run build
   3. cdk synth (Generate CloudFormation)
   4. cdk deploy (Deploy to AWS)

BACKEND SERVICES
├─ Lambda Functions
│  ├─ TypeScript compilation
│  ├─ Dependency bundling
│  └─ CDK deployment
│
└─ ECS Services
   ├─ Docker image build
   ├─ ECR push
   └─ ECS task update

FRONTEND
├─ Web Components
│  ├─ Vue header (npm run build)
│  ├─ Svelte uploader (npm run build)
│  ├─ Angular personas (npm run build)
│  └─ Solid.js results (npm run build)
│
├─ React Shell
│  ├─ Import Web Components
│  ├─ npm run build
│  └─ S3 sync + CloudFront invalidation

DATABASE
├─ Schema Migrations
│  ├─ database/schema.sql
│  ├─ database/migrations/*.sql
│  └─ Run via Lambda or direct connection
│
└─ Seed Data
   └─ database/seed-samples.sql
```

---

## Key Architectural Decisions

### 1. Micro-Frontend with Web Components
**Decision**: Use Web Components to integrate multiple frameworks
**Rationale**: 
- Showcase framework diversity
- Independent deployment
- Technology agnostic integration
- Real-world micro-frontend pattern

### 2. Serverless Architecture
**Decision**: Use Lambda + ECS Fargate instead of EC2
**Rationale**:
- Auto-scaling
- Pay-per-use pricing
- No server management
- High availability built-in

### 3. Async Processing with SNS
**Decision**: Decouple API from long-running analysis
**Rationale**:
- Immediate API response
- Better user experience
- Scalability
- Retry logic for failures

### 4. WebSocket for Real-Time Updates
**Decision**: Use WebSocket instead of polling
**Rationale**:
- Lower latency
- Reduced API calls
- Better user experience
- Progressive result display

### 5. Polyglot Microservices
**Decision**: Separate services for Python, Node.js, Rust
**Rationale**:
- Language-specific analysis tools
- Independent scaling
- Technology showcase
- Parallel processing

### 6. Amazon Bedrock for AI
**Decision**: Use Bedrock instead of self-hosted LLM
**Rationale**:
- Managed service
- No infrastructure overhead
- Claude 3 Sonnet quality
- Pay-per-token pricing

### 7. RDS PostgreSQL
**Decision**: Use RDS instead of DynamoDB
**Rationale**:
- Complex queries (history, filtering)
- ACID transactions
- Relational data model
- Familiar SQL interface

---

## Performance Characteristics

### Latency Targets
- API Response: < 200ms
- WebSocket Message: < 100ms
- Persona Generation: ~5-8 seconds each
- Polyglot Analysis: ~2-5 seconds each
- Total Analysis: 30-60 seconds

### Throughput
- Concurrent Analyses: 100+
- API Requests/sec: 1000+
- WebSocket Connections: 1000+
- Database Connections: 100

### Scalability Limits
- Lambda Concurrency: 1000 (default)
- ECS Tasks: Auto-scale 1-10 per service
- RDS Connections: 100 (t4g.micro)
- S3: Unlimited
- Bedrock: Rate limited by AWS

---

## Cost Estimation (Monthly)

### Compute
- Lambda: ~$50 (1M requests)
- ECS Fargate: ~$30 (3 tasks, low utilization)

### Storage
- RDS: ~$15 (db.t4g.micro)
- S3: ~$5 (100 GB)

### Data Transfer
- CloudFront: ~$10 (100 GB)
- NAT Gateway: ~$30

### AI Services
- Bedrock: ~$100 (10K analyses)

### Other
- API Gateway: ~$5
- Secrets Manager: ~$1
- CloudWatch: ~$5

**Total: ~$250/month** (moderate usage)

---

## Disaster Recovery

### Backup Strategy
- RDS: Automated daily backups (7 days)
- S3: Versioning enabled
- Infrastructure: CDK code in Git

### Recovery Time Objective (RTO)
- Infrastructure: 30 minutes (CDK redeploy)
- Database: 15 minutes (RDS restore)
- Frontend: 5 minutes (S3 sync)

### Recovery Point Objective (RPO)
- Database: 5 minutes (automated backups)
- Code uploads: 0 (S3 versioning)
- Infrastructure: 0 (IaC in Git)

---

*This architecture documentation is part of the Frankenstein's Séance project for the Kiro Hackathon.*
