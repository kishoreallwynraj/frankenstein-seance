# Sample Codes Handler

Lambda function for serving sample code files for the Frankenstein's Séance application.

## Purpose

This handler provides pre-built code samples with known issues for users to quickly test the analysis system without uploading their own code. Samples are stored in the RDS PostgreSQL database and retrieved via the `SampleCodeRepository`.

## Features

- Serves sample code files from RDS database
- Returns metadata and full code content for samples
- Supports filtering by language and issue type
- Provides expected issues for each sample
- CORS-enabled for frontend integration

## Implementation

### Handlers

#### Main Handler: `handler`
Lists all samples or filters by query parameters.

**Method:** GET  
**Path:** `/samples`

**Query Parameters:**
- `language` (optional): Filter by programming language (e.g., "python", "javascript")
- `issue_type` (optional): Filter by issue type (e.g., "memory_leak", "security")

**Response:**
```json
[
  {
    "id": 1,
    "title": "Memory Leak Example",
    "description": "Python code with unclosed file handles",
    "language": "python",
    "issue_type": "memory_leak",
    "code_content": "def read_file():\n    f = open('data.txt')\n    return f.read()",
    "expected_issues": [
      {
        "type": "resource_leak",
        "severity": "high",
        "description": "File handles opened but never closed"
      }
    ]
  }
]
```

#### Get By ID Handler: `getSampleByIdHandler`
Returns a specific sample by ID.

**Method:** GET  
**Path:** `/samples/{id}`

**Response:**
```json
{
  "id": 1,
  "title": "Memory Leak Example",
  "description": "Python code with unclosed file handles",
  "language": "python",
  "issue_type": "memory_leak",
  "code_content": "def read_file():\n    f = open('data.txt')\n    return f.read()",
  "expected_issues": [...]
}
```

### Database Integration

Uses the shared `@frankenstein/database` package:
- `DatabaseClient`: PostgreSQL connection management
- `SampleCodeRepository`: Sample CRUD operations

Connection pooling is handled at the Lambda level with singleton instances.

## Environment Variables

Required for RDS connection:
- `RDS_HOST`: PostgreSQL host (default: 'localhost')
- `RDS_PORT`: PostgreSQL port (default: '5432')
- `RDS_DATABASE`: Database name (default: 'frankenstein_seance')
- `RDS_USER`: Database user (default: 'admin')
- `RDS_PASSWORD`: Database password (required in production)

## Error Handling

- **400 Bad Request**: Missing required parameters (for getSampleByIdHandler)
- **404 Not Found**: Sample not found
- **405 Method Not Allowed**: Non-GET request
- **500 Internal Server Error**: Database or processing errors

All errors include descriptive messages in the response body.

## CORS Configuration

Configured for cross-origin requests:
- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Headers: Content-Type`
- `Access-Control-Allow-Methods: GET, OPTIONS`

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Test
npm test

# Local development
npm run dev
```

## Testing

Test the handler locally:

```bash
# List all samples
curl http://localhost:3000/samples

# Filter by language
curl http://localhost:3000/samples?language=python

# Filter by issue type
curl http://localhost:3000/samples?issue_type=security

# Get specific sample
curl http://localhost:3000/samples/1
```

## Deployment

Deployed as part of the main CDK stack. The Lambda function is configured with:
- VPC access to RDS database
- Environment variables from Secrets Manager
- CloudWatch Logs for monitoring
- API Gateway integration

### CDK Configuration

```typescript
const samplesHandler = new lambda.Function(this, 'SamplesHandler', {
  runtime: lambda.Runtime.NODEJS_20_X,
  handler: 'dist/index.handler',  // Handler points to compiled code in dist/
  code: lambda.Code.fromAsset('../backend/samples-handler', {
    exclude: ['node_modules/@types', 'src', '*.test.ts', 'tests', 'coverage']
  }),
  timeout: cdk.Duration.seconds(10),
  memorySize: 256,
  environment: {
    RDS_HOST: dbInstance.dbInstanceEndpointAddress,
    RDS_PORT: dbInstance.dbInstanceEndpointPort,
    RDS_DATABASE: 'frankenstein_seance',
    RDS_USER: dbCredentials.secretValueFromJson('username').unsafeUnwrap(),
    RDS_PASSWORD: dbCredentials.secretValueFromJson('password').unsafeUnwrap()
  },
  vpc: vpc,
  vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS }
});
```

**Important Notes:**
- The handler path is `dist/index.handler` because the Lambda asset includes the entire `samples-handler` directory (excluding source files and tests), and the compiled JavaScript is in the `dist` subdirectory
- Source TypeScript files (`src/`), tests, and type definitions are excluded from the deployment package to reduce bundle size
- The Lambda must be deployed in a VPC with access to the RDS instance

## Sample Data

Samples are seeded into the database using `database/seed-samples.ts`. See `database/SEED-README.md` for details on the seeding process.

Available sample types:
- **memory_leak**: Resource management issues
- **security**: SQL injection, XSS vulnerabilities
- **performance**: O(n²) algorithms, inefficient patterns
- **code_smell**: Callback hell, deeply nested code
- **legacy_patterns**: Outdated coding practices

## Integration

The frontend uses this endpoint to populate the sample code selector in the Svelte uploader component:

```typescript
// In React shell
const samples = await apiClient.getSamples();

// Pass to Svelte uploader
<svelte-uploader samples={JSON.stringify(samples)} />
```

## Related Documentation

- [Database Package](../database/README.md) - Shared database client and repositories
- [Sample Code Repository](../database/src/repositories/sample-code-repository.ts) - Repository implementation
- [Database Seeding](../../database/SEED-README.md) - How samples are populated
- [API Architecture](../../infrastructure/API-ARCHITECTURE.md) - Overall API design
