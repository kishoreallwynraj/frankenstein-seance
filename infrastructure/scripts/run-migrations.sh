#!/bin/bash

# Script to run database migrations on RDS PostgreSQL instance
# This script should be run after CDK deployment

set -e

echo "=========================================="
echo "Frankenstein's Séance - Database Migration"
echo "=========================================="
echo ""

# Get stack outputs
echo "Retrieving database connection information from CloudFormation..."
DB_ENDPOINT=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query "Stacks[0].Outputs[?OutputKey=='DatabaseEndpoint'].OutputValue" \
  --output text)

DB_PORT=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query "Stacks[0].Outputs[?OutputKey=='DatabasePort'].OutputValue" \
  --output text)

DB_NAME=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query "Stacks[0].Outputs[?OutputKey=='DatabaseName'].OutputValue" \
  --output text)

SECRET_ARN=$(aws cloudformation describe-stacks \
  --stack-name FrankensteinStack \
  --query "Stacks[0].Outputs[?OutputKey=='DatabaseSecretArn'].OutputValue" \
  --output text)

echo "Database Endpoint: $DB_ENDPOINT"
echo "Database Port: $DB_PORT"
echo "Database Name: $DB_NAME"
echo ""

# Get database credentials from Secrets Manager
echo "Retrieving database credentials from Secrets Manager..."
DB_CREDENTIALS=$(aws secretsmanager get-secret-value \
  --secret-id "$SECRET_ARN" \
  --query SecretString \
  --output text)

DB_USERNAME=$(echo "$DB_CREDENTIALS" | jq -r '.username')
DB_PASSWORD=$(echo "$DB_CREDENTIALS" | jq -r '.password')

echo "Username: $DB_USERNAME"
echo ""

# Check if psql is installed
if ! command -v psql &> /dev/null; then
    echo "ERROR: psql is not installed. Please install PostgreSQL client."
    echo "  macOS: brew install postgresql"
    echo "  Ubuntu/Debian: sudo apt-get install postgresql-client"
    echo "  Amazon Linux: sudo yum install postgresql"
    exit 1
fi

# Test database connection
echo "Testing database connection..."
export PGPASSWORD="$DB_PASSWORD"
if psql -h "$DB_ENDPOINT" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_NAME" -c "SELECT version();" > /dev/null 2>&1; then
    echo "✓ Database connection successful"
else
    echo "✗ Failed to connect to database"
    echo ""
    echo "This might be because:"
    echo "  1. The RDS instance is still initializing (wait a few minutes)"
    echo "  2. Your IP is not allowed in the security group"
    echo "  3. You're not connected to the VPC (use a bastion host or VPN)"
    echo ""
    echo "To connect from your local machine, you need to:"
    echo "  1. Create a bastion host in the public subnet"
    echo "  2. Use SSH tunneling: ssh -L 5432:$DB_ENDPOINT:$DB_PORT ec2-user@bastion-ip"
    echo "  3. Or use AWS Systems Manager Session Manager for port forwarding"
    exit 1
fi

echo ""
echo "Running database schema migration..."
psql -h "$DB_ENDPOINT" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_NAME" -f ../database/schema.sql

if [ $? -eq 0 ]; then
    echo "✓ Schema migration completed successfully"
else
    echo "✗ Schema migration failed"
    exit 1
fi

echo ""
echo "Seeding sample codes..."
psql -h "$DB_ENDPOINT" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_NAME" -f ../database/seed-samples.sql

if [ $? -eq 0 ]; then
    echo "✓ Sample codes seeded successfully"
else
    echo "✗ Sample code seeding failed"
    exit 1
fi

echo ""
echo "=========================================="
echo "Database migration completed successfully!"
echo "=========================================="
echo ""
echo "Database connection string:"
echo "postgresql://$DB_USERNAME:[PASSWORD]@$DB_ENDPOINT:$DB_PORT/$DB_NAME"
echo ""
echo "To connect manually:"
echo "psql -h $DB_ENDPOINT -p $DB_PORT -U $DB_USERNAME -d $DB_NAME"
echo ""

# Clean up password from environment
unset PGPASSWORD
