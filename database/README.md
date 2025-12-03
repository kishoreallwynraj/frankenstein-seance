# Database Schema Documentation

## Overview

This directory contains the PostgreSQL database schema for Frankenstein's Séance. The schema supports:
- Anonymous user sessions
- Code analysis storage with AI results
- Sample code library
- WebSocket connection tracking
- Automatic data cleanup

## Schema Files

- `schema.sql` - Complete database schema with tables, indexes, functions, and views

## Tables

### sessions
Tracks anonymous user sessions for analysis history.

**Columns:**
- `session_id` (UUID, PK) - Unique session identifier
- `created_at` (TIMESTAMP) - Session creation time
- `last_accessed` (TIMESTAMP) - Last activity timestamp
- `user_agent` (TEXT) - Browser user agent
- `ip_address` (INET) - Client IP address

**Indexes:**
- `idx_sessions_created_at` - For cleanup queries
- `idx_sessions_last_accessed` - For activity tracking

### analyses
Stores code analysis results with persona responses and synthesis.

**Columns:**
- `id` (SERIAL, PK) - Analysis ID
- `session_id` (UUID, FK) - References sessions
- `filename` (VARCHAR) - Original filename
- `language` (VARCHAR) - Programming language
- `code_content` (TEXT) - Encrypted code content
- `file_size` (INTEGER) - File size in bytes
- `initial_analysis` (JSONB) - Initial AI analysis
- `persona_responses` (JSONB) - Array of persona responses
- `synthesis` (JSONB) - Final synthesis
- `status` (VARCHAR) - Processing status
- `error_message` (TEXT) - Error details if failed
- `processing_time_ms` (INTEGER) - Processing duration
- `created_at` (TIMESTAMP) - Analysis start time
- `completed_at` (TIMESTAMP) - Analysis completion time

**Indexes:**
- `idx_analyses_session_id` - For user history queries
- `idx_analyses_created_at` - For time-based queries
- `idx_analyses_status` - For status filtering
- `idx_analyses_language` - For language filtering
- GIN indexes on JSONB columns for content search

### sample_codes
Pre-built code samples for quick demos.

**Columns:**
- `id` (SERIAL, PK) - Sample ID
- `title` (VARCHAR) - Sample title
- `description` (TEXT) - Sample description
- `language` (VARCHAR) - Programming language
- `issue_type` (VARCHAR) - Type of issue demonstrated
- `code_content` (TEXT) - Sample code
- `expected_issues` (JSONB) - Pre-defined issues
- `created_at` (TIMESTAMP) - Creation time
- `updated_at` (TIMESTAMP) - Last update time
- `is_active` (BOOLEAN) - Active status

**Indexes:**
- `idx_sample_codes_language` - For language filtering
- `idx_sample_codes_issue_type` - For issue type filtering
- `idx_sample_codes_is_active` - For active samples only

### websocket_connections
Tracks active WebSocket connections for real-time updates.

**Columns:**
- `connection_id` (VARCHAR, PK) - WebSocket connection ID
- `session_id` (UUID, FK) - References sessions
- `analysis_id` (INTEGER, FK) - References analyses
- `connected_at` (TIMESTAMP) - Connection time
- `last_ping` (TIMESTAMP) - Last ping time

**Indexes:**
- `idx_websocket_connections_last_ping` - For stale connection cleanup
- `idx_websocket_connections_session_id` - For session queries

## Functions

### cleanup_old_data()
Removes data older than 30 days and stale connections.

**Returns:**
- `deleted_analyses` - Number of analyses deleted
- `deleted_sessions` - Number of sessions deleted
- `deleted_connections` - Number of connections deleted

**Usage:**
```sql
SELECT * FROM cleanup_old_data();
```

**Scheduling:**
This function should be called periodically (e.g., daily) via AWS EventBridge or a cron job.

### get_recent_analyses(session_id, limit)
Retrieves recent analyses for a session.

**Parameters:**
- `p_session_id` (UUID) - Session ID
- `p_limit` (INTEGER) - Max results (default: 10)

**Returns:**
- Analysis summary with issue counts

**Usage:**
```sql
SELECT * FROM get_recent_analyses('abc-123-def-456'::UUID, 10);
```

### get_analysis_stats(session_id)
Gets analysis statistics for a session.

**Parameters:**
- `p_session_id` (UUID) - Session ID

**Returns:**
- Total analyses count
- Languages analyzed
- Average processing time
- Total issues found

**Usage:**
```sql
SELECT * FROM get_analysis_stats('abc-123-def-456'::UUID);
```

## Views

### analysis_summary
Provides analysis overview without sensitive code content.

**Usage:**
```sql
SELECT * FROM analysis_summary WHERE session_id = 'abc-123-def-456'::UUID;
```

### active_sessions
Shows sessions active in the last 7 days with analysis counts.

**Usage:**
```sql
SELECT * FROM active_sessions ORDER BY last_accessed DESC;
```

## Setup Instructions

### 1. Create Database
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE frankenstein_seance;

# Connect to database
\c frankenstein_seance
```

### 2. Run Schema
```bash
# Run schema file
psql -U postgres -d frankenstein_seance -f database/schema.sql
```

### 3. Verify Installation
```sql
-- Check tables
\dt

-- Check functions
\df

-- Check views
\dv

-- Verify sample query
SELECT * FROM active_sessions;
```

## Data Management

### Seeding Sample Codes

The database includes 5 pre-built sample codes for quick demos. To populate them:

**Option 1: TypeScript Script (Recommended)**
```bash
cd database
npm install
npm run seed
```

**Option 2: Shell Script**
```bash
cd database
./seed-samples.sh
```

**Option 3: SQL Script**
```bash
psql -U postgres -d frankenstein_seance -f seed-samples.sql
```

The TypeScript script (`seed-samples.ts`) provides:
- Type-safe database operations
- Better error handling
- Detailed progress output
- Can be imported for testing/automation

See [SEED-README.md](./SEED-README.md) and [SEED-QUICK-START.md](./SEED-QUICK-START.md) for detailed documentation.

### Manually Inserting Sample Codes
```sql
INSERT INTO sample_codes (title, description, language, issue_type, code_content, expected_issues)
VALUES (
    'Memory Leak Example',
    'Python code with unclosed file handle',
    'python',
    'memory_leak',
    'def read_file():\n    f = open("data.txt")\n    return f.read()',
    '{"issues": [{"type": "memory_leak", "severity": "high", "description": "File handle not closed"}]}'::jsonb
);
```

### Creating a Session
```sql
INSERT INTO sessions (session_id, user_agent, ip_address)
VALUES (
    uuid_generate_v4(),
    'Mozilla/5.0...',
    '192.168.1.1'::inet
)
RETURNING session_id;
```

### Storing Analysis Results
```sql
INSERT INTO analyses (
    session_id,
    filename,
    language,
    code_content,
    file_size,
    initial_analysis,
    persona_responses,
    synthesis,
    status,
    processing_time_ms,
    completed_at
)
VALUES (
    'abc-123-def-456'::UUID,
    'example.py',
    'python',
    'encrypted_code_here',
    1024,
    '{"issues": [...]}'::jsonb,
    '[{"persona": "Grace Hopper", "response": "..."}]'::jsonb,
    '{"summary": "...", "recommendations": [...]}'::jsonb,
    'complete',
    5432,
    CURRENT_TIMESTAMP
);
```

### Querying User History
```sql
-- Get recent analyses
SELECT * FROM get_recent_analyses('abc-123-def-456'::UUID, 10);

-- Get full analysis details
SELECT 
    id,
    filename,
    language,
    status,
    created_at,
    persona_responses,
    synthesis
FROM analyses
WHERE session_id = 'abc-123-def-456'::UUID
ORDER BY created_at DESC
LIMIT 10;
```

### Cleanup Old Data
```sql
-- Manual cleanup
SELECT * FROM cleanup_old_data();

-- Check what would be deleted (dry run)
SELECT COUNT(*) FROM analyses WHERE created_at < NOW() - INTERVAL '30 days';
SELECT COUNT(*) FROM sessions WHERE last_accessed < NOW() - INTERVAL '30 days';
```

## Performance Considerations

### Indexes
All common query patterns are indexed:
- Session-based queries (session_id)
- Time-based queries (created_at, last_accessed)
- Status filtering (status)
- Language filtering (language)
- JSONB content search (GIN indexes)

### JSONB Storage
Analysis results are stored as JSONB for:
- Flexibility in schema evolution
- Efficient querying with GIN indexes
- Native JSON operations in PostgreSQL

### Partitioning (Future)
For high-volume deployments, consider partitioning the `analyses` table by month:
```sql
CREATE TABLE analyses_2024_11 PARTITION OF analyses
    FOR VALUES FROM ('2024-11-01') TO ('2024-12-01');
```

## Security

### Encryption
- Code content should be encrypted with AWS KMS before storage
- Sensitive data should never be logged
- Use SSL/TLS for database connections

### Access Control
```sql
-- Create application user
CREATE USER frankenstein_app WITH PASSWORD 'secure_password';

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO frankenstein_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO frankenstein_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO frankenstein_app;
```

### Rate Limiting
Implement rate limiting at the application layer:
```sql
-- Check recent uploads
SELECT COUNT(*) 
FROM analyses 
WHERE session_id = 'abc-123-def-456'::UUID 
AND created_at > NOW() - INTERVAL '1 hour';
```

## Monitoring

### Key Metrics
```sql
-- Total analyses
SELECT COUNT(*) FROM analyses;

-- Analyses by status
SELECT status, COUNT(*) FROM analyses GROUP BY status;

-- Average processing time
SELECT AVG(processing_time_ms) FROM analyses WHERE status = 'complete';

-- Active sessions (last 24 hours)
SELECT COUNT(*) FROM sessions WHERE last_accessed > NOW() - INTERVAL '24 hours';

-- Database size
SELECT pg_size_pretty(pg_database_size('frankenstein_seance'));
```

### Alerts
Set up monitoring for:
- Failed analyses (status = 'error')
- Long processing times (> 30 seconds)
- Database size growth
- Connection pool exhaustion

## Backup and Recovery

### Backup
```bash
# Full database backup
pg_dump -U postgres frankenstein_seance > backup.sql

# Schema only
pg_dump -U postgres --schema-only frankenstein_seance > schema_backup.sql

# Data only
pg_dump -U postgres --data-only frankenstein_seance > data_backup.sql
```

### Restore
```bash
# Restore from backup
psql -U postgres frankenstein_seance < backup.sql
```

## Migration Strategy

When updating the schema:
1. Create migration script with version number
2. Test on development database
3. Backup production database
4. Apply migration during maintenance window
5. Verify data integrity
6. Monitor for issues

Example migration:
```sql
-- Migration: Add new column
ALTER TABLE analyses ADD COLUMN IF NOT EXISTS new_field TEXT;

-- Update existing data if needed
UPDATE analyses SET new_field = 'default_value' WHERE new_field IS NULL;
```

## Troubleshooting

### Common Issues

**Issue: Slow queries**
```sql
-- Check query performance
EXPLAIN ANALYZE SELECT * FROM analyses WHERE session_id = 'abc-123'::UUID;

-- Check missing indexes
SELECT schemaname, tablename, attname, n_distinct, correlation
FROM pg_stats
WHERE schemaname = 'public' AND tablename = 'analyses';
```

**Issue: Disk space**
```sql
-- Check table sizes
SELECT 
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Run cleanup
SELECT * FROM cleanup_old_data();
```

**Issue: Connection pool exhausted**
```sql
-- Check active connections
SELECT count(*) FROM pg_stat_activity WHERE datname = 'frankenstein_seance';

-- Kill idle connections
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE datname = 'frankenstein_seance' 
AND state = 'idle' 
AND state_change < NOW() - INTERVAL '10 minutes';
```

## References

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [JSONB Performance](https://www.postgresql.org/docs/current/datatype-json.html)
- [AWS RDS PostgreSQL](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html)
