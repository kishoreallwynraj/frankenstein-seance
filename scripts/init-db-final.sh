#!/bin/bash

set -e

echo "Initializing database..."

# Get connection details
DB_SECRET_ARN="arn:aws:secretsmanager:us-east-1:173354151604:secret:frankenstein-seance-db-credentials-Ydpaaa"
DB_ENDPOINT="frankensteinseancestack-databaseb269d8bb-dxek6btevl3j.c0dg7o0iutsv.us-east-1.rds.amazonaws.com"

# Get VPC config
ORCHESTRATOR=$(aws lambda list-functions --query "Functions[?contains(FunctionName, 'Orchestrator')].FunctionName" --output text | head -1)
VPC_CONFIG=$(aws lambda get-function-configuration --function-name "$ORCHESTRATOR" --query 'VpcConfig')
SUBNET_IDS=$(echo $VPC_CONFIG | jq -r '.SubnetIds[]' | tr '\n' ',' | sed 's/,$//')
SG_IDS=$(echo $VPC_CONFIG | jq -r '.SecurityGroupIds[]' | tr '\n' ',' | sed 's/,$//')
ROLE_ARN=$(aws lambda get-function-configuration --function-name "$ORCHESTRATOR" --query 'Role' --output text)

# Create Lambda code
cat > /tmp/db-init.js << 'EOF'
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const { Client } = require('pg');

exports.handler = async (event) => {
    console.log('Initializing database...');
    
    try {
        // Get credentials
        const sm = new SecretsManagerClient({});
        const secretResponse = await sm.send(new GetSecretValueCommand({ 
            SecretId: process.env.DB_SECRET_ARN
        }));
        const credentials = JSON.parse(secretResponse.SecretString);
        
        // Connect
        const client = new Client({
            host: process.env.DB_ENDPOINT,
            port: 5432,
            database: 'frankenstein_seance',
            user: credentials.username,
            password: credentials.password,
            ssl: { rejectUnauthorized: false }
        });
        
        await client.connect();
        console.log('✓ Connected');
        
        // Create schema
        await client.query(`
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
            
            CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions(created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_analyses_session_id ON analyses(session_id);
            CREATE INDEX IF NOT EXISTS idx_analyses_status ON analyses(status);
            CREATE INDEX IF NOT EXISTS idx_sample_codes_language ON sample_codes(language);
        `);
        console.log('✓ Schema created');
        
        // Insert samples
        await client.query(`
            INSERT INTO sample_codes (filename, language, code, description, category)
            VALUES 
                ('memory-leak.py', 'python', $1, 'Memory leak example', 'performance'),
                ('sql-injection.js', 'javascript', $2, 'SQL injection vulnerability', 'security'),
                ('legacy-code.py', 'python', $3, 'Legacy code', 'code-smell')
            ON CONFLICT DO NOTHING
        `, [
            'cache = {}\ndef process_data(data):\n    cache[data] = data * 2\n    return cache[data]',
            'const query = "SELECT * FROM users WHERE id = " + userId;\ndb.query(query);',
            'def calculate(x,y,z):\n    result=x+y*z\n    return result'
        ]);
        console.log('✓ Samples inserted');
        
        const result = await client.query('SELECT COUNT(*) FROM sample_codes');
        await client.end();
        
        return {
            statusCode: 200,
            body: JSON.stringify({ 
                message: 'Success',
                sampleCount: result.rows[0].count
            })
        };
    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};
EOF

# Package
cd /tmp
rm -rf node_modules package*.json 2>/dev/null || true
npm init -y > /dev/null 2>&1
npm install @aws-sdk/client-secrets-manager pg > /dev/null 2>&1
zip -q -r db-init-lambda.zip db-init.js node_modules

# Create Lambda
aws lambda create-function \
    --function-name FrankensteinDbInit \
    --runtime nodejs20.x \
    --role "$ROLE_ARN" \
    --handler db-init.handler \
    --zip-file fileb://db-init-lambda.zip \
    --timeout 300 \
    --memory-size 512 \
    --vpc-config "SubnetIds=$SUBNET_IDS,SecurityGroupIds=$SG_IDS" \
    --environment "Variables={DB_SECRET_ARN=$DB_SECRET_ARN,DB_ENDPOINT=$DB_ENDPOINT}" \
    > /dev/null 2>&1

aws lambda wait function-active --function-name FrankensteinDbInit

# Invoke
aws lambda invoke \
    --function-name FrankensteinDbInit \
    --log-type Tail \
    --query 'LogResult' \
    --output text \
    /tmp/response.json | base64 -d

echo ""
cat /tmp/response.json | jq '.'

# Cleanup
aws lambda delete-function --function-name FrankensteinDbInit 2>/dev/null || true
rm -f /tmp/db-init.js /tmp/db-init-lambda.zip /tmp/response.json

echo ""
echo "✅ Done! Test with: curl https://ano1jdh6e1.execute-api.us-east-1.amazonaws.com/prod/samples"
