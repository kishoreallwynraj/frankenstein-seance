# History Handler Lambda Function

Lambda function to retrieve and manage user's code analysis history for Frankenstein's Séance.

## Features

- **List Analyses**: Retrieve paginated list of user's analyses with filtering
- **Get Analysis Details**: Retrieve full details of a specific analysis including decrypted code
- **Clear History**: Delete all analyses for a session
- **Filtering**: Filter by language, date range
- **Pagination**: Efficient pagination with configurable page size
- **Encryption**: Automatic decryption of stored code content using AWS KMS

## API Endpoints

### GET /history

Retrieve paginated list of analyses for a session.

**Headers:**
- `X-Session-Id` (required): User's session ID

**Query Parameters:**
- `page` (optional, default: 1): Page number
- `pageSize` (optional, default: 10, max: 50): Items per page
- `language` (optional): Filter by programming language
- `startDate` (optional): Filter analyses after this date (ISO 8601)
- `endDate` (optional): Filter analyses before this date (ISO 8601)

**Response:**
```json
{
  "analyses": [
    {
      "id": 1,
      "filename": "test.py",
      "language": "python",
      "status": "complete",
      "created_at": "2024-01-01T00:00:00Z",
      "issue_count": 3,
      "summary": "Found 3 issues including..."
    }
  ],
  "total": 25,
  "page": 1,
  "pageSize": 10,
  "hasMore": true
}
```

### GET /history/{id}

Retrieve full details of a specific analysis.

**Headers:**
- `X-Session-Id` (required): User's session ID

**Path Parameters:**
- `id`: Analysis ID

**Response:**
```json
{
  "id": 1,
  "filename": "test.py",
  "language": "python",
  "code": "def hello():\n    print('world')",
  "status": "complete",
  "created_at": "2024-01-01T00:00:00Z",
  "initial_analysis": {
    "issues": [...]
  },
  "persona_responses": [...],
  "synthesis": {...},
  "processing_time_ms": 5000
}
```

### DELETE /history

Clear all analyses for a session.

**Headers:**
- `X-Session-Id` (required): User's session ID

**Response:**
```json
{
  "message": "History cleared successfully",
  "deletedCount": 5
}
```

## Environment Variables

- `RDS_HOST`: PostgreSQL host
- `RDS_PORT`: PostgreSQL port (default: 5432)
- `RDS_DATABASE`: Database name
- `RDS_USER`: Database user
- `RDS_PASSWORD`: Database password
- `AWS_REGION`: AWS region for KMS (default: us-east-1)

## Development

### Install Dependencies

```bash
npm install
```

### Run Tests

```bash
npm test
```

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

## Database Schema

The handler expects the following PostgreSQL schema:

```sql
CREATE TABLE analyses (
    id SERIAL PRIMARY KEY,
    session_id UUID NOT NULL,
    filename VARCHAR(255) NOT NULL,
    language VARCHAR(50) NOT NULL,
    code_content TEXT NOT NULL,  -- Encrypted with KMS
    file_size INTEGER NOT NULL,
    initial_analysis JSONB,
    persona_responses JSONB,
    synthesis JSONB,
    status VARCHAR(50) DEFAULT 'processing',
    error_message TEXT,
    processing_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_session_analyses (session_id, created_at DESC)
);
```

## Error Handling

The handler returns appropriate HTTP status codes:

- `200`: Success
- `400`: Bad request (missing session ID, invalid parameters)
- `404`: Analysis not found
- `500`: Internal server error

All errors include a JSON response with `error` and optional `details` fields.

## Security

- Code content is encrypted at rest using AWS KMS
- Session-based access control (users can only access their own analyses)
- Input validation on all parameters
- SQL injection prevention through parameterized queries
- CORS headers configured for frontend access

## Performance

- Connection pooling for database connections
- Efficient pagination with LIMIT/OFFSET
- Indexes on frequently queried columns
- Summary truncation in list view to reduce payload size
- Lazy decryption (only when retrieving full analysis details)

## Testing

The handler includes comprehensive unit tests covering:

- All API endpoints
- Pagination and filtering
- Error handling
- Database operations
- Encryption/decryption
- Edge cases

Run tests with coverage:

```bash
npm test -- --coverage
```

## Deployment

This Lambda function is deployed as part of the Frankenstein Stack CDK infrastructure.

See `infrastructure/lib/frankenstein-stack.ts` for deployment configuration.
