# RDS PostgreSQL Setup Guide

This guide explains how to set up and manage the RDS PostgreSQL database for Frankenstein's Séance.

## Overview

The application uses Amazon RDS PostgreSQL 15 for persistent data storage:
- **Instance Type**: t4g.micro (ARM-based, cost-effective)
- **Storage**: 20GB GP3 with auto-scaling up to 100GB
- **Backup**: 7-day retention with automated backups
- **Encryption**: Storage encryption enabled
- **Monitoring**: Performance Insights and CloudWatch Logs enabled

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         VPC                                 │
│                                                             │
│  ┌──────────────────┐         ┌──────────────────┐        │
│  │  Private Subnet  │         │  Private Subnet  │        │
│  │      AZ-1        │         │      AZ-2        │        │
│  │                  │         │                  │        │
│  │  ┌────────────┐  │         │  ┌────────────┐  │        │
│  │  │  Lambda    │──┼─────────┼──│    RDS     │  │        │
│  │  │ Functions  │  │         │  │ PostgreSQL │  │        │
│  │  └────────────┘  │         │  └────────────┘  │        │
│  │                  │         │                  │        │
│  │  ┌────────────┐  │         │                  │        │
│  │  │    ECS     │──┼─────────┼──────────────────┘        │
│  │  │  Services  │  │         │                           │
│  │  └────────────┘  │         │                           │
│  └──────────────────┘         └──────────────────┘        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Database Schema

The database includes the following tables:

### Core Tables
- **sessions**: Anonymous user sessions for tracking analysis history
- **analyses**: Code analysis results with AI persona responses
- **sample_codes**: Pre-built code samples for quick demos
- **websocket_connections**: Active WebSocket connections (optional)

### Key Features
- UUID-based session IDs
- JSONB columns for flexible storage of analysis results
- Automatic cleanup of old data (30 days)
- Indexes optimized for common queries
- Functions for data retrieval and statistics

## Deployment

### 1. Deploy Infrastructure

```bash
cd infrastructure
npm install
npm run build
cdk deploy
```

This will create:
- RDS PostgreSQL instance
- Security groups
- Database credentials in Secrets Manager
- VPC and networking

### 2. Initialize Database

After deployment, you need to run the schema migrations. There are two methods:

#### Method A: Using npm Script (Recommended)

```bash
cd infrastructure
npm run init-db
```

This script will:
1. Retrieve database credentials from Secrets Manager
2. Test the connection
3. Run schema migrations
4. Seed sample codes
5. Verify the setup

**Note**: This runs `ts-node scripts/init-database.ts` with all required dependencies.

#### Method B: Using the Bash Script

```bash
cd infrastructure
./scripts/run-migrations.sh
```

**Note**: Both methods require network access to the RDS instance. See "Accessing the Database" section below.

## Accessing the Database

The RDS instance is in a private subnet and not directly accessible from the internet. You have several options:

### Option 1: Bastion Host (Recommended for Development)

1. Create an EC2 instance in the public subnet
2. SSH into the bastion host
3. Install PostgreSQL client: `sudo yum install postgresql15`
4. Connect to RDS from the bastion

```bash
# On bastion host
psql -h <DB_ENDPOINT> -p 5432 -U frankenstein_admin -d frankenstein_seance
```

### Option 2: SSH Tunnel

```bash
# Create SSH tunnel through bastion
ssh -L 5432:<DB_ENDPOINT>:5432 ec2-user@<BASTION_IP>

# In another terminal, connect to localhost
psql -h localhost -p 5432 -U frankenstein_admin -d frankenstein_seance
```

### Option 3: AWS Systems Manager Session Manager

```bash
# Start port forwarding session
aws ssm start-session \
  --target <INSTANCE_ID> \
  --document-name AWS-StartPortForwardingSessionToRemoteHost \
  --parameters '{"host":["<DB_ENDPOINT>"],"portNumber":["5432"],"localPortNumber":["5432"]}'

# Connect to localhost
psql -h localhost -p 5432 -U frankenstein_admin -d frankenstein_seance
```

### Option 4: Lambda Function (For Production)

Deploy a Lambda function in the VPC to run migrations:

```typescript
// The init-database.ts script can be packaged as a Lambda function
// It will have VPC access and can connect to RDS directly
```

## Getting Database Credentials

Credentials are stored in AWS Secrets Manager:

```bash
# Get secret ARN from CloudFormation
SECRET_ARN=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query "Stacks[0].Outputs[?OutputKey=='DatabaseSecretArn'].OutputValue" \
  --output text)

# Retrieve credentials
aws secretsmanager get-secret-value \
  --secret-id "$SECRET_ARN" \
  --query SecretString \
  --output text | jq
```

## Database Configuration

### Connection Parameters

The Lambda functions automatically receive these environment variables:
- `DB_SECRET_ARN`: ARN of the secret containing credentials
- `DB_HOST`: RDS endpoint address
- `DB_PORT`: Database port (5432)
- `DB_NAME`: Database name (frankenstein_seance)

### Connection Pooling

For Lambda functions, use connection pooling to avoid exhausting database connections:

```typescript
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: credentials.username,
  password: credentials.password,
  max: 5, // Maximum connections per Lambda instance
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  ssl: {
    rejectUnauthorized: false,
  },
});
```

## Monitoring

### CloudWatch Metrics

Monitor these key metrics:
- **DatabaseConnections**: Number of active connections
- **CPUUtilization**: CPU usage percentage
- **FreeableMemory**: Available memory
- **ReadLatency/WriteLatency**: I/O performance
- **FreeStorageSpace**: Available disk space

### Performance Insights

Performance Insights is enabled and provides:
- Top SQL queries by execution time
- Wait events analysis
- Database load metrics

Access via AWS Console: RDS → Performance Insights

### CloudWatch Logs

The following logs are exported to CloudWatch:
- **postgresql**: PostgreSQL server logs
- **upgrade**: Database upgrade logs

## Maintenance

### Automated Backups

- **Backup Window**: 03:00-04:00 UTC
- **Retention**: 7 days
- **Maintenance Window**: Sunday 04:00-05:00 UTC

### Manual Snapshots

Create manual snapshots before major changes:

```bash
aws rds create-db-snapshot \
  --db-instance-identifier <INSTANCE_ID> \
  --db-snapshot-identifier frankenstein-manual-snapshot-$(date +%Y%m%d)
```

### Data Cleanup

The database includes an automatic cleanup function:

```sql
-- Run cleanup manually
SELECT * FROM cleanup_old_data();

-- This deletes:
-- - Analyses older than 30 days
-- - Orphaned sessions
-- - Stale WebSocket connections
```

To schedule automatic cleanup, create an EventBridge rule that triggers a Lambda function.

## Troubleshooting

### Connection Timeout

**Problem**: Cannot connect to database

**Solutions**:
1. Check security group allows inbound traffic on port 5432
2. Verify Lambda/EC2 is in the same VPC
3. Check RDS instance status (must be "available")
4. Verify credentials are correct

### Too Many Connections

**Problem**: "FATAL: too many connections"

**Solutions**:
1. Increase `max_connections` parameter (default: 100)
2. Implement connection pooling in Lambda functions
3. Close connections properly after use
4. Monitor active connections in CloudWatch

### Slow Queries

**Problem**: Queries taking too long

**Solutions**:
1. Check Performance Insights for slow queries
2. Add indexes for frequently queried columns
3. Analyze query plans with `EXPLAIN ANALYZE`
4. Consider increasing instance size

### Storage Full

**Problem**: Running out of storage space

**Solutions**:
1. Storage auto-scaling is enabled (up to 100GB)
2. Run cleanup function to delete old data
3. Check for large tables: `SELECT pg_size_pretty(pg_total_relation_size('table_name'))`
4. Manually increase storage if needed

## Cost Optimization

### Current Configuration
- **Instance**: t4g.micro (~$13/month)
- **Storage**: 20GB GP3 (~$2.40/month)
- **Backups**: 7 days (~$2/month for 20GB)
- **Total**: ~$17-20/month

### Cost Reduction Tips
1. Use t4g instances (ARM-based, 20% cheaper)
2. Reduce backup retention if not needed
3. Delete old data regularly
4. Use storage auto-scaling instead of over-provisioning
5. Consider Aurora Serverless for variable workloads

## Security Best Practices

1. **Encryption**: Storage encryption is enabled
2. **Credentials**: Stored in Secrets Manager, rotated automatically
3. **Network**: Database in private subnet, no public access
4. **SSL**: Use SSL connections from Lambda functions
5. **IAM**: Use IAM database authentication for enhanced security
6. **Monitoring**: Enable CloudWatch alarms for suspicious activity

## Useful SQL Queries

### Check Database Size
```sql
SELECT pg_size_pretty(pg_database_size('frankenstein_seance'));
```

### List All Tables
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
```

### Count Records
```sql
SELECT 
  'sessions' as table_name, COUNT(*) as count FROM sessions
UNION ALL
SELECT 'analyses', COUNT(*) FROM analyses
UNION ALL
SELECT 'sample_codes', COUNT(*) FROM sample_codes;
```

### Recent Analyses
```sql
SELECT id, filename, language, status, created_at 
FROM analyses 
ORDER BY created_at DESC 
LIMIT 10;
```

### Active Sessions
```sql
SELECT * FROM active_sessions;
```

### Database Statistics
```sql
SELECT * FROM get_analysis_stats('<session_id>');
```

## References

- [AWS RDS PostgreSQL Documentation](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html)
- [PostgreSQL 15 Documentation](https://www.postgresql.org/docs/15/)
- [Database Schema](../database/schema.sql)
- [Sample Data](../database/seed-samples.sql)
