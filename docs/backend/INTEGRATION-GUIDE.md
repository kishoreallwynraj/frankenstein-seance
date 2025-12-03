# Database Layer Integration Guide

This guide shows how to integrate the database access layer (`@frankenstein/database` v1.0.0) with existing Lambda functions.

## Package Information

- **Package**: `@frankenstein/database`
- **Version**: 1.0.0
- **Main**: `dist/index.js`
- **Types**: `dist/index.d.ts`
- **Dependencies**: 
  - `pg` (^8.11.3) - PostgreSQL client
  - `@aws-sdk/client-kms` (^3.450.0) - AWS KMS for credential encryption

## Installation in Lambda Functions

### 1. Add as Dependency

In your Lambda function's `package.json`:

```json
{
  "dependencies": {
    "@frankenstein/database": "file:../database"
  }
}
```

Then run:
```bash
npm install
```

### 2. Update Orchestrator Lambda

**File: `backend/orchestrator/src/index.ts`**

```typescript
import { createDatabaseFromEnv } from '@frankenstein/database';

// Create database instance (reuse across invocations)
let db: Database | null = null;

export const handler = async (event: any) => {
  // Initialize database connection (reused across warm starts)
  if (!db) {
    db = createDatabaseFromEnv();
    await db.connect();
  }

  try {
    const { sessionId, code, filename, language } = JSON.parse(event.body);

    // Get or create session
    const session = await db.sessions.getOrCreate(sessionId);

    // Create analysis record
    const analysis = await db.analyses.create({
      session_id: session.session_id,
      filename,
      language,
      code_content: code, // Will be encrypted in Task 23
      file_size: Buffer.byteLength(code, 'utf8'),
      status: 'processing',
    });

    // Perform analysis...
    const startTime = Date.now();
    
    // ... analysis logic ...

    // Update with results
    await db.analyses.update(analysis.id, {
      initial_analysis: { issues: [] },
      persona_responses: [],
      synthesis: { summary: 'Analysis complete' },
      status: 'complete',
      processing_time_ms: Date.now() - startTime,
      completed_at: new Date(),
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        analysisId: analysis.id,
        sessionId: session.session_id,
      }),
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
```

### 3. Update History Handler Lambda

**File: `backend/history-handler/src/index.ts`**

```typescript
import { createDatabaseFromEnv } from '@frankenstein/database';

let db: Database | null = null;

export const handler = async (event: any) => {
  if (!db) {
    db = createDatabaseFromEnv();
    await db.connect();
  }

  try {
    const sessionId = event.headers['x-session-id'];
    const { page = 1, pageSize = 10, language } = event.queryStringParameters || {};

    // Query analyses
    const { analyses, total } = await db.analyses.query({
      session_id: sessionId,
      language,
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize),
    });

    // Get summaries (without code content)
    const summaries = await db.analyses.getSummaries(sessionId, parseInt(pageSize));

    // Get statistics
    const stats = await db.cleanup.getAnalysisStats(sessionId);

    return {
      statusCode: 200,
      body: JSON.stringify({
        analyses: summaries,
        total,
        stats,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      }),
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
```

### 4. Update Upload Handler Lambda

**File: `backend/upload-handler/src/index.ts`**

```typescript
import { createDatabaseFromEnv } from '@frankenstein/database';

let db: Database | null = null;

export const handler = async (event: any) => {
  if (!db) {
    db = createDatabaseFromEnv();
    await db.connect();
  }

  try {
    const sessionId = event.headers['x-session-id'];
    
    // Get or create session
    const session = await db.sessions.getOrCreate(
      sessionId,
      event.headers['user-agent'],
      event.requestContext.identity.sourceIp
    );

    // ... file upload logic ...

    return {
      statusCode: 200,
      body: JSON.stringify({
        sessionId: session.session_id,
        message: 'File uploaded successfully',
      }),
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
```

### 5. Update WebSocket Handler Lambda

**File: `backend/websocket-handler/src/index.ts`**

```typescript
import { createDatabaseFromEnv } from '@frankenstein/database';

let db: Database | null = null;

export const handler = async (event: any) => {
  if (!db) {
    db = createDatabaseFromEnv();
    await db.connect();
  }

  const { connectionId } = event.requestContext;
  const routeKey = event.requestContext.routeKey;

  try {
    switch (routeKey) {
      case '$connect':
        // Register connection
        await db.websockets.create(connectionId);
        return { statusCode: 200 };

      case '$disconnect':
        // Remove connection
        await db.websockets.delete(connectionId);
        return { statusCode: 200 };

      case '$default':
        // Update ping time
        await db.websockets.updatePing(connectionId);
        return { statusCode: 200 };

      default:
        return { statusCode: 400 };
    }
  } catch (error) {
    console.error('Error:', error);
    return { statusCode: 500 };
  }
};
```

## Environment Variables

Ensure these environment variables are set in your Lambda functions:

```typescript
// In CDK stack
const orchestrator = new lambda.Function(this, 'Orchestrator', {
  // ... other config ...
  environment: {
    RDS_HOST: rds.dbInstanceEndpointAddress,
    RDS_PORT: rds.dbInstanceEndpointPort,
    RDS_DATABASE: 'frankenstein_seance',
    RDS_USER: 'admin',
    RDS_PASSWORD: dbSecret.secretValueFromJson('password').toString(),
    DB_POOL_MAX: '10',
    DB_IDLE_TIMEOUT: '30000',
    DB_CONNECTION_TIMEOUT: '2000',
  },
});
```

## Sample Code Seeding

Create a script to seed sample codes:

**File: `database/scripts/seed-samples.ts`**

```typescript
import { createDatabaseFromEnv } from '@frankenstein/database';
import * as fs from 'fs';
import * as path from 'path';

async function seedSamples() {
  const db = createDatabaseFromEnv();
  await db.connect();

  try {
    // Read metadata
    const metadataPath = path.join(__dirname, '../../sample-codes/metadata.json');
    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));

    for (const sample of metadata.samples) {
      // Read code content
      const codePath = path.join(__dirname, '../../sample-codes', sample.filename);
      const codeContent = fs.readFileSync(codePath, 'utf8');

      // Create sample
      await db.sampleCodes.create({
        title: sample.title,
        description: sample.description,
        language: sample.language,
        issue_type: sample.issue_type,
        code_content: codeContent,
        expected_issues: sample.expected_issues,
      });

      console.log(`✓ Seeded: ${sample.title}`);
    }

    console.log('\n✅ All samples seeded successfully');
  } catch (error) {
    console.error('Error seeding samples:', error);
    process.exit(1);
  } finally {
    await db.close();
  }
}

seedSamples();
```

## Cleanup Scheduled Task

Create a Lambda function for periodic cleanup:

**File: `backend/cleanup-handler/src/index.ts`**

```typescript
import { createDatabaseFromEnv } from '@frankenstein/database';

export const handler = async () => {
  const db = createDatabaseFromEnv();
  await db.connect();

  try {
    // Run cleanup
    const result = await db.cleanup.cleanupOldData();

    console.log('Cleanup results:', {
      deletedAnalyses: result.deleted_analyses,
      deletedSessions: result.deleted_sessions,
      deletedConnections: result.deleted_connections,
    });

    return {
      statusCode: 200,
      body: JSON.stringify(result),
    };
  } catch (error) {
    console.error('Cleanup error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Cleanup failed' }),
    };
  } finally {
    await db.close();
  }
};
```

Schedule this with EventBridge:

```typescript
// In CDK stack
const cleanupFunction = new lambda.Function(this, 'CleanupFunction', {
  // ... config ...
});

// Run daily at 2 AM
new events.Rule(this, 'CleanupSchedule', {
  schedule: events.Schedule.cron({ hour: '2', minute: '0' }),
  targets: [new targets.LambdaFunction(cleanupFunction)],
});
```

## Testing Integration

Test the integration locally:

```typescript
// test-integration.ts
import { Database } from '@frankenstein/database';

async function test() {
  const db = new Database({
    host: 'localhost',
    port: 5432,
    database: 'frankenstein_seance',
    user: 'postgres',
    password: 'password',
  });

  await db.connect();

  // Test session creation
  const session = await db.sessions.create();
  console.log('Created session:', session.session_id);

  // Test analysis creation
  const analysis = await db.analyses.create({
    session_id: session.session_id,
    filename: 'test.py',
    language: 'python',
    code_content: 'print("hello")',
    file_size: 100,
  });
  console.log('Created analysis:', analysis.id);

  // Test query
  const { analyses, total } = await db.analyses.query({
    session_id: session.session_id,
    limit: 10,
  });
  console.log('Found analyses:', total);

  await db.close();
}

test().catch(console.error);
```

## Best Practices

1. **Reuse Database Instance**: Create once per Lambda container, reuse across invocations
2. **Handle Errors**: Always wrap database calls in try-catch
3. **Close Connections**: Use `finally` blocks or Lambda lifecycle hooks
4. **Monitor Pool**: Check pool statistics in CloudWatch
5. **Use Transactions**: For operations that need to be atomic
6. **Validate Input**: Always validate before database operations
7. **Log Errors**: Log detailed error information for debugging

## Troubleshooting

### Connection Timeout
```typescript
// Increase timeout in config
const db = new Database({
  // ...
  connectionTimeoutMillis: 5000, // 5 seconds
});
```

### Pool Exhaustion
```typescript
// Increase pool size
const db = new Database({
  // ...
  max: 20, // More connections
});
```

### Query Performance
```typescript
// Check pool stats
const stats = db.getPoolStats();
console.log('Pool stats:', stats);

// Use indexes in queries
// Ensure database has proper indexes (see schema.sql)
```

## Migration from Existing Code

If you have existing database code in Lambda functions:

1. Install the database package
2. Replace direct `pg` usage with repository methods
3. Update environment variables
4. Test thoroughly
5. Deploy incrementally

Example migration:

**Before:**
```typescript
const pool = new Pool({ /* config */ });
const result = await pool.query('SELECT * FROM analyses WHERE id = $1', [id]);
```

**After:**
```typescript
const db = createDatabaseFromEnv();
await db.connect();
const analysis = await db.analyses.findById(id);
```

## Conclusion

The database access layer provides a clean, type-safe interface for all database operations. Follow this guide to integrate it with your Lambda functions and enjoy improved code quality, maintainability, and testability.
