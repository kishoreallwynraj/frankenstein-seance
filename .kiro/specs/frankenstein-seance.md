# Frankenstein's Séance - Project Spec

## Overview

Build an AI-powered code analysis platform where legendary programmers (as AI personas) review code and provide solutions in their signature programming languages. The system stitches together multiple language runtimes into one cohesive application.

## Goals

1. Create an engaging, spooky UI for code analysis
2. Implement AI personas of famous programmers
3. Integrate multiple programming language services
4. Deploy to AWS with scalable architecture
5. Showcase all Kiro features (specs, steering, hooks, MCP, vibe coding)

## Architecture

### High-Level Flow

```
User uploads code
    ↓
Frontend (React) → API Gateway → Lambda (Orchestrator)
    ↓
AWS Bedrock (Claude) - AI Analysis
    ↓
Polyglot Services (Python, Node.js, Rust)
    ↓
AI Synthesis & Response
    ↓
Frontend displays results with spooky UI
```

## Phase 1: Foundation & AI Analysis

### Requirements
- Set up project structure
- Create basic React frontend
- Implement AWS Lambda for AI orchestration
- Integrate AWS Bedrock for code analysis
- Create AI persona prompts

### Tasks
- [ ] Initialize React app with TypeScript
- [ ] Set up AWS CDK for infrastructure
- [ ] Create Lambda function for code analysis
- [ ] Integrate Bedrock Claude API
- [ ] Design AI persona prompt templates
- [ ] Build basic file upload UI

### Acceptance Criteria
- User can upload a code file
- AI analyzes code and identifies issues
- AI responds in persona of one programmer
- Results display in frontend

## Phase 2: Polyglot Services

### Requirements
- Create microservices in different languages
- Each service provides code analysis/suggestions
- Services communicate via API Gateway

### Tasks
- [ ] Create Python service (modern baseline)
- [ ] Create Node.js service (JavaScript era)
- [ ] Create Rust service (systems programming)
- [ ] Set up API Gateway routes
- [ ] Implement service discovery
- [ ] Add error handling

### Acceptance Criteria
- Each service can analyze code independently
- Services return language-specific suggestions
- All services accessible via unified API

## Phase 3: The Stitching (Integration)

### Requirements
- Orchestrate multiple services together
- Combine results from all personas
- AI synthesizes final recommendation

### Tasks
- [ ] Implement parallel service calls
- [ ] Aggregate results from all services
- [ ] AI synthesis of combined insights
- [ ] Handle timeouts and failures gracefully
- [ ] Add caching layer (Redis)

### Acceptance Criteria
- All services process code simultaneously
- Results combined into coherent response
- Performance under 5 seconds for typical code

## Phase 4: Haunted UI

### Requirements
- Spooky laboratory/séance aesthetic
- Animated transitions
- Real-time updates during analysis
- Responsive design

### Tasks
- [ ] Design laboratory UI mockup
- [ ] Implement candle/flame animations
- [ ] Add loading states with spooky effects
- [ ] Create persona avatars/cards
- [ ] Build results display with syntax highlighting
- [ ] Add sound effects (optional)

### Acceptance Criteria
- UI is visually impressive and thematic
- Animations smooth and performant
- Mobile-friendly responsive design

## Phase 5: AWS Deployment

### Requirements
- Production-ready AWS infrastructure
- CI/CD pipeline
- Monitoring and logging
- Cost-optimized

### Tasks
- [ ] Complete AWS CDK stack
- [ ] Set up CloudFront + S3 for frontend
- [ ] Deploy Lambda functions
- [ ] Configure API Gateway
- [ ] Set up CloudWatch monitoring
- [ ] Add error tracking
- [ ] Configure custom domain (optional)

### Acceptance Criteria
- Application accessible via public URL
- All services running in production
- Monitoring dashboards active
- Costs within budget (~$50/month)

## Technical Decisions

### Why These Languages?
- **Python**: Easy to work with, great for demos, modern
- **Node.js**: JavaScript ecosystem, Lambda-friendly
- **Rust**: Shows technical depth, memory safety angle
- **Legacy concepts**: COBOL/C/Fortran shown conceptually via AI

### Why AWS?
- Bedrock for AI (Claude integration)
- Lambda for serverless compute
- Mature ecosystem
- Free tier friendly

### Why These Personas?
- Grace Hopper: COBOL, debugging pioneer, strong personality
- Dennis Ritchie: C language, Unix, minimalist philosophy
- Others: Represent different eras and paradigms

## Kiro Feature Integration

### Specs (This Document)
- Defines architecture and phases
- Guides implementation
- Tracks progress

### Steering Docs
- Language-specific conventions
- AI persona guidelines
- AWS patterns

### Agent Hooks
- Auto-compile on save
- Pre-deploy checks
- Test automation

### MCP
- AWS service integration
- Build tool automation
- Code analysis tools

### Vibe Coding
- UI prototyping
- Persona refinement
- Quick iterations

## Success Metrics

- ✅ Working demo with 3+ personas
- ✅ Code analysis actually works
- ✅ Deployed to AWS and accessible
- ✅ Spooky UI is impressive
- ✅ All Kiro features demonstrated
- ✅ 3-minute demo video complete
- ✅ Documentation in repo

## Timeline

- **Week 1**: Phase 1 (Foundation)
- **Week 2**: Phase 2 (Services) + Phase 3 (Integration)
- **Week 3**: Phase 4 (UI) + Phase 5 (Deployment)
- **Week 4**: Polish, video, submission

## Next Steps

1. Review and approve this spec
2. Set up steering docs
3. Configure agent hooks
4. Start Phase 1 implementation
