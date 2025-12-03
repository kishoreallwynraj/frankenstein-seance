# Sample Codes Seeder

This directory contains scripts to seed the database with sample code entries for Frankenstein's Séance.

## Overview

The seeder populates the `sample_codes` table with pre-built code examples that demonstrate various issues:
- Memory leaks (Python)
- SQL injection vulnerabilities (JavaScript)
- Performance issues (Python)
- Code smells (JavaScript)
- Legacy patterns (Python)

## Files

- `seed-samples.ts` - TypeScript seed script
- `seed-samples.sh` - Shell wrapper script
- `package.json` - Dependencies for seed script
- `tsconfig.json` - TypeScript configuration

## Prerequisites

1. PostgreSQL database running
2. Database schema created (run `schema.sql` first)
3. Node.js and npm installed

## Usage

### Option 1: Using Shell Script (Recommended)

```bash
# Local development
cd database
./seed-samples.sh

# Production
./seed-samples.sh production
```

### Option 2: Using npm

```bash
cd database
npm install
npm run seed
```

### Option 3: Using ts-node directly

```bash
cd database
npm install
npx ts-node seed-samples.ts
```

## Environment Variables

The seed script uses these environment variables for database connection:

- `DB_HOST` - Database host (default: localhost)
- `DB_PORT` - Database port (default: 5432)
- `DB_NAME` - Database name (default: frankenstein_seance)
- `DB_USER` - Database user (default: postgres)
- `DB_PASSWORD` - Database password (default: postgres)

### Example with custom connection

```bash
DB_HOST=my-rds-instance.amazonaws.com \
DB_USER=admin \
DB_PASSWORD=secret \
npm run seed
```

## What Gets Seeded

The script reads from `../sample-codes/` directory:

1. **memory-leak.py** - Python code with unclosed file handles
2. **sql-injection.js** - Node.js code with SQL injection vulnerabilities
3. **performance-issue.py** - Python code with O(n²) algorithms
4. **code-smell.js** - JavaScript with callback hell and code smells
5. **legacy-code.py** - Python with outdated patterns

Each sample includes:
- Title and description
- Programming language
- Issue type category
- Full code content
- Expected issues (for consistent demos)
- Learning points

## Verification

After seeding, the script will display:
- Total number of samples inserted
- Count by programming language

You can also verify manually:

```sql
-- Check total count
SELECT COUNT(*) FROM sample_codes;

-- View all samples
SELECT id, title, language, issue_type FROM sample_codes;

-- Check by language
SELECT language, COUNT(*) 
FROM sample_codes 
GROUP BY language;
```

## Re-seeding

The seed script clears existing sample codes before inserting new ones. To preserve existing data, comment out the `clearSampleCodes()` call in `seed-samples.ts`.

## Integration with Application

The seeded samples are accessed via:

1. **Backend API**: `GET /samples` endpoint (history-handler Lambda)
2. **Database Repository**: `SampleCodeRepository` in `backend/database/`
3. **Frontend**: Sample selector dropdown in Svelte uploader component

## Troubleshooting

### Connection refused

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution**: Ensure PostgreSQL is running:
```bash
# Check if PostgreSQL is running
pg_isready

# Start PostgreSQL (macOS)
brew services start postgresql

# Start PostgreSQL (Linux)
sudo systemctl start postgresql
```

### Authentication failed

```
Error: password authentication failed for user "postgres"
```

**Solution**: Check your database credentials and update environment variables.

### Table doesn't exist

```
Error: relation "sample_codes" does not exist
```

**Solution**: Run the schema first:
```bash
psql -U postgres -d frankenstein_seance -f schema.sql
```

### Permission denied

```
Error: permission denied for table sample_codes
```

**Solution**: Grant permissions to your database user:
```sql
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_user;
```

## AWS RDS Seeding

For seeding AWS RDS in production:

1. Get RDS endpoint from AWS Console or CDK outputs
2. Use AWS Secrets Manager for credentials
3. Run from EC2 instance or use SSH tunnel

```bash
# Using SSH tunnel to RDS
ssh -L 5432:your-rds-endpoint:5432 ec2-user@your-bastion-host

# Then run seed script
DB_HOST=localhost \
DB_USER=admin \
DB_PASSWORD=$(aws secretsmanager get-secret-value --secret-id rds-password --query SecretString --output text) \
npm run seed
```

## Sample Code Updates

To update sample codes:

1. Edit files in `sample-codes/` directory
2. Update `sample-codes/metadata.json` if needed
3. Re-run seed script

The seed script will replace existing samples with updated versions.

## Testing

After seeding, test the samples endpoint:

```bash
# Local API
curl http://localhost:3000/samples

# Production API
curl https://your-api-gateway-url/samples
```

Expected response:
```json
{
  "samples": [
    {
      "id": 1,
      "title": "Memory Leak Example",
      "language": "python",
      "description": "Python code with unclosed file handles...",
      "issueType": "memory_leak"
    },
    ...
  ]
}
```
