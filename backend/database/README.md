# Database Access Layer

Shared database access layer for Frankenstein's Séance. Provides a centralized, type-safe interface for PostgreSQL operations with connection pooling, transaction support, and comprehensive error handling.

## Package Information

- **Package Name**: `@frankenstein/database`
- **Version**: 1.0.0
- **Main Entry**: `dist/index.js`
- **Type Definitions**: `dist/index.d.ts`

## Features

- **Connection Pooling**: Efficient connection management with configurable pool size
- **Type Safety**: Full TypeScript support with comprehensive type definitions
- **Repository Pattern**: Clean separation of concerns with dedicated repositories
- **Transaction Support**: Built-in transaction handling with automatic rollback
- **Error Handling**: Comprehensive error handling and logging
- **AWS KMS Integration**: Secure credential management with AWS KMS encryption
- **Testing**: Full test coverage with Jest

## Installation

```bash
cd backend/database
npm install
```

## Dependencies

### Production Dependencies
- `pg` (^8.11.3): PostgreSQL client for Node.js
- `@aws-sdk/client-kms` (^3.450.0): AWS KMS client for credential encryption

### Development Dependencies
- TypeScript (^5.2.2)
- Jest (^29.7.0) with ts-jest
- ESLint with TypeScript support
- Type definitions for Node.js and pg

## Usage

### Basic Setup

```typescript
import { Database, createDatabaseFromEnv } from '@frankenstein/database';

// Create from environment variables
const db = createDatabaseFromEnv();

// Or create with custom config
const db = new Database({
  host: 'localhost',
  port: 5432,
  database: 'frankenstein_seance',
  user: 'postgres',
  password: 'password',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Connect to database
await db.connect();

// Check health
console.log('Database healthy:', db.isHealthy());

// Close connections when done
await db.close();
```

### Session Operations

```typescript
// Create a new session
const session = await db.sessions.create('Mozilla/5.0', '192.168.1.1');

// Find session by ID
const session = await db.sessions.findById(sessionId);

// Get or create session
const session = await db.sessions.getOrCreate(sessionId, userAgent, ipAddress);

// Update last accessed time
await db.sessions.updateLastAccessed(sessionId);

// Delete session
await db.sessions.delete(sessionId);

// Get active sessions
const activeSessions = await db.sessions.getActiveSessions(100);

// Delete old sessions
const deletedCount = await db.sessions.deleteOldSessions();
```

### Analysis Operations

```typescript
// Create a new analysis
const analysis = await db.analyses.create({
  session_id: sessionId,
  filename: 'test.py',
  language: 'python',
  code_content: 'print("hello")',
  file_size: 100,
  status: 'queued',
});

// Find analysis by ID
const analysis = await db.analyses.findById(analysisId, sessionId);

// Update analysis
const updated = await db.analyses.update(analysisId, {
  status: 'complete',
  processing_time_ms: 5000,
  initial_analysis: { issues: [] },
  persona_responses: [],
  synthesis: { summary: 'All good!' },
});

// Query analyses with filters
const { analyses, total } = await db.analyses.query({
  session_id: sessionId,
  language: 'python',
  status: 'complete',
  limit: 10,
  offset: 0,
});

// Get analysis summaries (without code content)
const summaries = await db.analyses.getSummaries(sessionId, 10);

// Get analysis statistics
const stats = await db.analyses.getStats(sessionId);

// Delete analysis
await db.analyses.delete(analysisId, sessionId);

// Delete all analyses for a session
await db.analyses.deleteBySession(sessionId);

// Delete old analyses
await db.analyses.deleteOldAnalyses();
```

### Sample Code Operations

```typescript
// Create sample code
const sample = await db.sampleCodes.create({
  title: 'Memory Leak Example',
  description: 'Python code with unclosed file handle',
  language: 'python',
  issue_type: 'memory_leak',
  code_content: 'f = open("file.txt")\ndata = f.read()',
  expected_issues: { issues: [] },
});

// Find sample by ID
const sample = await db.sampleCodes.findById(sampleId);

// Get all active samples
const samples = await db.sampleCodes.findAll(true);

// Get samples by language
const pythonSamples = await db.sampleCodes.findByLanguage('python');

// Get samples by issue type
const securitySamples = await db.sampleCodes.findByIssueType('security');

// Update sample
await db.sampleCodes.update(sampleId, {
  title: 'Updated Title',
});

// Activate/deactivate sample
await db.sampleCodes.setActive(sampleId, false);

// Delete sample
await db.sampleCodes.delete(sampleId);

// Get count by language
const counts = await db.sampleCodes.getCountByLanguage();
```

### WebSocket Connection Operations

```typescript
// Register connection
const connection = await db.websockets.create(connectionId, sessionId, analysisId);

// Find connection
const connection = await db.websockets.findById(connectionId);

// Find connections by session
const connections = await db.websockets.findBySession(sessionId);

// Find connections by analysis
const connections = await db.websockets.findByAnalysis(analysisId);

// Update ping time
await db.websockets.updatePing(connectionId);

// Update analysis ID
await db.websockets.updateAnalysisId(connectionId, analysisId);

// Delete connection
await db.websockets.delete(connectionId);

// Delete stale connections
await db.websockets.deleteStaleConnections();

// Get active connection count
const count = await db.websockets.getActiveCount();
```

### Cleanup Operations

```typescript
// Run cleanup function (removes old data)
const result = await db.cleanup.cleanupOldData();
console.log(`Deleted ${result.deleted_analyses} analyses`);
console.log(`Deleted ${result.deleted_sessions} sessions`);
console.log(`Deleted ${result.deleted_connections} connections`);

// Get recent analyses using database function
const recent = await db.cleanup.getRecentAnalyses(sessionId, 10);

// Get analysis stats using database function
const stats = await db.cleanup.getAnalysisStats(sessionId);
```

### Transaction Support

```typescript
// Execute operations in a transaction
await db.client.transaction(async (client) => {
  // Create session
  const sessionResult = await client.query(
    'INSERT INTO sessions DEFAULT VALUES RETURNING session_id',
  );
  const sessionId = sessionResult.rows[0].session_id;

  // Create analysis
  await client.query(
    'INSERT INTO analyses (session_id, filename, language, code_content, file_size) VALUES ($1, $2, $3, $4, $5)',
    [sessionId, 'test.py', 'python', 'print("hello")', 100],
  );

  // If any operation fails, transaction will be rolled back automatically
});
```

### Pool Statistics

```typescript
const stats = db.getPoolStats();
console.log(`Total connections: ${stats.total}`);
console.log(`Idle connections: ${stats.idle}`);
console.log(`Waiting requests: ${stats.waiting}`);
```

## Environment Variables

The database layer supports two naming conventions for environment variables. The standard `DB_*` convention is recommended, but the legacy `RDS_*` convention is also supported for backward compatibility.

### Standard Convention (Recommended)
- `DB_HOST`: Database host (default: `localhost`)
- `DB_PORT`: Database port (default: `5432`)
- `DB_NAME`: Database name (default: `frankenstein_seance`)
- `DB_USER`: Database user (default: `postgres`)
- `DB_PASSWORD`: Database password (required)

### Legacy AWS RDS Convention
- `RDS_HOST`: Database host (default: `localhost`)
- `RDS_PORT`: Database port (default: `5432`)
- `RDS_DATABASE`: Database name (default: `frankenstein_seance`)
- `RDS_USER`: Database user (default: `postgres`)
- `RDS_PASSWORD`: Database password (required)

### Connection Pool Settings (Both Conventions)
- `DB_POOL_MAX`: Maximum pool size (default: `10`)
- `DB_IDLE_TIMEOUT`: Idle timeout in milliseconds (default: `30000`)
- `DB_CONNECTION_TIMEOUT`: Connection timeout in milliseconds (default: `2000`)

**Note**: If both naming conventions are present, `DB_*` variables take precedence over `RDS_*` variables. This allows for gradual migration from the legacy naming convention.

## Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage
```

## Building

```bash
# Build TypeScript
npm run build

# Output will be in dist/
```

## Available Scripts

- `npm run build`: Compile TypeScript to JavaScript
- `npm test`: Run tests with coverage
- `npm run test:watch`: Run tests in watch mode
- `npm run lint`: Lint TypeScript files with ESLint

## Type Definitions

All types are exported from the main module:

```typescript
import {
  DatabaseConfig,
  Session,
  Analysis,
  CreateAnalysisInput,
  UpdateAnalysisInput,
  SampleCode,
  CreateSampleCodeInput,
  WebSocketConnection,
  AnalysisQueryParams,
  AnalysisSummary,
  AnalysisStats,
  CleanupResult,
} from '@frankenstein/database';
```

## Error Handling

All database operations throw errors that should be caught and handled:

```typescript
try {
  const analysis = await db.analyses.findById(analysisId);
  if (!analysis) {
    throw new Error('Analysis not found');
  }
} catch (error) {
  console.error('Database error:', error);
  // Handle error appropriately
}
```

## Best Practices

1. **Always close connections**: Call `db.close()` when shutting down
2. **Use transactions**: For operations that need to be atomic
3. **Handle errors**: Always wrap database calls in try-catch
4. **Use connection pooling**: Don't create multiple Database instances
5. **Monitor pool stats**: Check pool statistics to tune configuration
6. **Clean up old data**: Run cleanup operations periodically

## Integration with Lambda

```typescript
// Lambda handler example
import { Database, createDatabaseFromEnv } from '@frankenstein/database';

let db: Database | null = null;

export const handler = async (event: any) => {
  // Reuse connection across invocations
  if (!db) {
    db = createDatabaseFromEnv();
    await db.connect();
  }

  try {
    // Use database
    const session = await db.sessions.getOrCreate(event.sessionId);
    
    return {
      statusCode: 200,
      body: JSON.stringify({ sessionId: session.session_id }),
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

## License

MIT
