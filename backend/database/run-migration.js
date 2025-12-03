#!/usr/bin/env node
/**
 * Run database migration to fix analyses.id from SERIAL to UUID
 */

const { readFileSync } = require('fs');
const { join } = require('path');

// Set environment variables
process.env.DB_SECRET_ARN = 'frankenstein-seance-db-credentials';
process.env.AWS_REGION = 'us-east-1';

async function runMigration() {
  console.log('🔧 Starting database migration...\n');
  
  try {
    // Import the database module
    const { createDatabaseFromSecrets } = require('./dist/index.js');
    
    console.log('📡 Connecting to database...');
    const db = await createDatabaseFromSecrets();
    
    console.log('✅ Connected successfully\n');
    
    // Read migration SQL
    const migrationSQL = readFileSync(join(__dirname, '../../fix-analyses-schema.sql'), 'utf8');
    
    console.log('🔄 Running migration...\n');
    
    // Execute migration
    const client = await db.client.pool.connect();
    try {
      const result = await client.query(migrationSQL);
      console.log('✅ Migration completed successfully!\n');
      
      // Show any notices
      if (result.rows && result.rows.length > 0) {
        console.log('Schema verification:');
        console.table(result.rows);
      }
    } finally {
      client.release();
    }

    await db.close();
    console.log('\n✅ Done!');
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

runMigration();
