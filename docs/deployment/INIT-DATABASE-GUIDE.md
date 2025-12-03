# Database Initialization Guide

## Problem

The RDS database is in a private subnet within the Frankenstein VPC (10.0.x.x), but your EC2 instance is in the default VPC (172.31.x.x). They cannot communicate directly.

## Solutions

### Option 1: Use RDS Query Editor (Easiest)

1. Go to AWS Console → RDS → Query Editor
2. Select the database: `frankensteinseancestack-databaseb269d8bb-dxek6btevl3j`
3. Use Secrets Manager authentication with the secret ARN
4. Run the SQL from `database/schema.sql`
5. Run the SQL from `database/seed-samples.sql`

### Option 2: Create a Bastion Host

```bash
# Launch a small EC2 instance in the Frankenstein VPC
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t2.micro \
  --subnet-id <private-subnet-id> \
  --security-group-ids sg-01775eb6f67036dc2 \
  --key-name your-key

# SSH to it and run psql
```

### Option 3: Use AWS Systems Manager Session Manager

```bash
# Start a session to an EC2 in the VPC
aws ssm start-session --target <instance-id>

# Install psql
sudo yum install postgresql15 -y

# Connect and run SQL
PGPASSWORD='<password>' psql -h <endpoint> -U frankenstein_admin -d frankenstein_seance -f schema.sql
```

### Option 4: Manual SQL Execution (Recommended for Now)

Run this SQL directly in RDS Query Editor:

```sql
-- Create tables
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'active',
    metadata JSONB
);

CREATE TABLE IF NOT EXISTS sample_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename VARCHAR(255) NOT NULL,
    language VARCHAR(50) NOT NULL,
    code TEXT NOT NULL,
    description TEXT,
    category VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    language VARCHAR(50) NOT NULL,
    s3_key VARCHAR(500),
    status VARCHAR(50) DEFAULT 'pending',
    result JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analyses_session_id ON analyses(session_id);
CREATE INDEX IF NOT EXISTS idx_analyses_status ON analyses(status);
CREATE INDEX IF NOT EXISTS idx_sample_codes_language ON sample_codes(language);

-- Insert sample data
INSERT INTO sample_codes (filename, language, code, description, category)
VALUES 
    ('memory-leak.py', 'python', 'cache = {}
def process_data(data):
    cache[data] = data * 2
    return cache[data]', 'Memory leak example', 'performance'),
    ('sql-injection.js', 'javascript', 'const query = "SELECT * FROM users WHERE id = " + userId;
db.query(query);', 'SQL injection vulnerability', 'security'),
    ('legacy-code.py', 'python', 'def calculate(x,y,z):
    result=x+y*z
    return result', 'Legacy code with poor formatting', 'code-smell'),
    ('performance-issue.py', 'python', 'for i in range(1000000):
    data = []
    for j in range(100):
        data.append(j)', 'Performance issue with nested loops', 'performance'),
    ('code-smell.js', 'javascript', 'function doStuff(x) {
    if (x) {
        if (x > 0) {
            if (x < 100) {
                return true;
            }
        }
    }
    return false;
}', 'Code smell with deep nesting', 'code-smell')
ON CONFLICT DO NOTHING;
```

## Connection Details

Get the connection details:

```bash
./quick-init-db.sh
```

This will show:
- Database endpoint
- Secret ARN
- Username
- Password (retrieved from Secrets Manager)

## Verify Database

Once initialized, verify with:

```bash
# Test API endpoint
curl https://ano1jdh6e1.execute-api.us-east-1.amazonaws.com/prod/samples

# Should return the sample codes
```

## Next Steps

After database is initialized:

1. Build and deploy frontend
2. Test the full application
3. Monitor CloudWatch logs
