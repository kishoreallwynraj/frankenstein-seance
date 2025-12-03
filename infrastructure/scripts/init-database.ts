#!/usr/bin/env node

/**
 * Database initialization script
 * This script can be run locally or deployed as a Lambda function to initialize the RDS database
 */

import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

async function getStackOutputs(): Promise<Record<string, string>> {
  const cfnClient = new CloudFormationClient({});
  const command = new DescribeStacksCommand({ StackName: 'FrankensteinSeanceStack' });
  const response = await cfnClient.send(command);
  
  const outputs: Record<string, string> = {};
  response.Stacks?.[0]?.Outputs?.forEach((output: any) => {
    if (output.OutputKey && output.OutputValue) {
      outputs[output.OutputKey] = output.OutputValue;
    }
  });
  
  return outputs;
}

async function getDatabaseCredentials(secretArn: string): Promise<{ username: string; password: string }> {
  const client = new SecretsManagerClient({});
  const command = new GetSecretValueCommand({ SecretId: secretArn });
  const response = await client.send(command);
  
  if (!response.SecretString) {
    throw new Error('Secret string not found');
  }
  
  return JSON.parse(response.SecretString);
}

async function getDatabaseConfig(): Promise<DatabaseConfig> {
  console.log('Retrieving database configuration from CloudFormation...');
  const outputs = await getStackOutputs();
  
  const secretArn = outputs.DatabaseSecretArn;
  if (!secretArn) {
    throw new Error('DatabaseSecretArn not found in stack outputs');
  }
  
  console.log('Retrieving database credentials from Secrets Manager...');
  const credentials = await getDatabaseCredentials(secretArn);
  
  return {
    host: outputs.DatabaseEndpoint,
    port: parseInt(outputs.DatabasePort),
    database: outputs.DatabaseName,
    username: credentials.username,
    password: credentials.password,
  };
}

async function testConnection(config: DatabaseConfig): Promise<boolean> {
  const client = new Client({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    ssl: {
      rejectUnauthorized: false, // RDS uses self-signed certificates
    },
  });
  
  try {
    await client.connect();
    const result = await client.query('SELECT version()');
    console.log('✓ Database connection successful');
    console.log(`  PostgreSQL version: ${result.rows[0].version.split(',')[0]}`);
    await client.end();
    return true;
  } catch (error) {
    console.error('✗ Failed to connect to database:', error);
    return false;
  }
}

async function runMigration(config: DatabaseConfig, sqlFile: string): Promise<void> {
  const client = new Client({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    ssl: {
      rejectUnauthorized: false,
    },
  });
  
  try {
    await client.connect();
    
    const sqlPath = path.join(__dirname, '..', '..', 'database', sqlFile);
    const sql = fs.readFileSync(sqlPath, 'utf-8');
    
    console.log(`Running ${sqlFile}...`);
    await client.query(sql);
    console.log(`✓ ${sqlFile} completed successfully`);
    
    await client.end();
  } catch (error) {
    console.error(`✗ Failed to run ${sqlFile}:`, error);
    throw error;
  }
}

async function verifySchema(config: DatabaseConfig): Promise<void> {
  const client = new Client({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    ssl: {
      rejectUnauthorized: false,
    },
  });
  
  try {
    await client.connect();
    
    // Check if tables exist
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    
    console.log('\nDatabase tables:');
    result.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
    // Check sample codes count
    const samplesResult = await client.query('SELECT COUNT(*) FROM sample_codes');
    console.log(`\nSample codes: ${samplesResult.rows[0].count}`);
    
    await client.end();
  } catch (error) {
    console.error('✗ Failed to verify schema:', error);
    throw error;
  }
}

async function main() {
  console.log('==========================================');
  console.log('Frankenstein\'s Séance - Database Setup');
  console.log('==========================================\n');
  
  try {
    // Get database configuration
    const config = await getDatabaseConfig();
    console.log(`\nDatabase: ${config.database}`);
    console.log(`Host: ${config.host}`);
    console.log(`Port: ${config.port}`);
    console.log(`Username: ${config.username}\n`);
    
    // Test connection
    console.log('Testing database connection...');
    const connected = await testConnection(config);
    if (!connected) {
      console.error('\nConnection failed. Please check:');
      console.error('  1. RDS instance is running and available');
      console.error('  2. Security groups allow access from your location');
      console.error('  3. You are connected to the VPC (via bastion, VPN, or running in Lambda)');
      process.exit(1);
    }
    
    // Run schema migration
    console.log('\nRunning schema migration...');
    await runMigration(config, 'schema.sql');
    
    // Seed sample codes
    console.log('\nSeeding sample codes...');
    await runMigration(config, 'seed-samples.sql');
    
    // Verify schema
    console.log('\nVerifying database schema...');
    await verifySchema(config);
    
    console.log('\n==========================================');
    console.log('Database setup completed successfully!');
    console.log('==========================================\n');
    
    console.log('Connection string:');
    console.log(`postgresql://${config.username}:[PASSWORD]@${config.host}:${config.port}/${config.database}\n`);
    
  } catch (error) {
    console.error('\n✗ Database setup failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

export { main, getDatabaseConfig, testConnection, runMigration, verifySchema };
