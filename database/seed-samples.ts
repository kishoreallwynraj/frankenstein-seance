#!/usr/bin/env node
/**
 * Seed script for sample codes
 * Populates the database with sample code entries from sample-codes/ directory
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';

interface SampleMetadata {
  id: string;
  filename: string;
  title: string;
  language: string;
  description: string;
  issueType: string;
  difficulty: string;
  expectedIssues: any[];
  learningPoints: string[];
}

interface Metadata {
  samples: SampleMetadata[];
  metadata: {
    version: string;
    created: string;
    description: string;
    purpose: string;
    totalSamples: number;
    languages: string[];
    categories: string[];
  };
}

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'frankenstein_seance',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

/**
 * Read sample code file
 */
function readSampleCode(filename: string): string {
  const filePath = join(__dirname, '..', 'sample-codes', filename);
  return readFileSync(filePath, 'utf-8');
}

/**
 * Read metadata file
 */
function readMetadata(): Metadata {
  const metadataPath = join(__dirname, '..', 'sample-codes', 'metadata.json');
  const content = readFileSync(metadataPath, 'utf-8');
  return JSON.parse(content);
}

/**
 * Insert sample code into database
 */
async function insertSampleCode(sample: SampleMetadata): Promise<void> {
  const codeContent = readSampleCode(sample.filename);
  
  const query = `
    INSERT INTO sample_codes (
      title, description, language, issue_type, code_content, expected_issues
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT DO NOTHING
  `;

  const values = [
    sample.title,
    sample.description,
    sample.language,
    sample.issueType,
    codeContent,
    JSON.stringify(sample.expectedIssues),
  ];

  await pool.query(query, values);
  console.log(`✓ Inserted: ${sample.title} (${sample.language})`);
}

/**
 * Clear existing sample codes
 */
async function clearSampleCodes(): Promise<void> {
  const query = 'DELETE FROM sample_codes';
  await pool.query(query);
  console.log('✓ Cleared existing sample codes');
}

/**
 * Main seed function
 */
async function seed(): Promise<void> {
  try {
    console.log('Starting sample codes seed...\n');

    // Read metadata
    const metadata = readMetadata();
    console.log(`Found ${metadata.samples.length} sample codes to seed\n`);

    // Clear existing data (optional - comment out if you want to keep existing)
    await clearSampleCodes();
    console.log('');

    // Insert each sample
    for (const sample of metadata.samples) {
      await insertSampleCode(sample);
    }

    // Verify insertion
    const countResult = await pool.query('SELECT COUNT(*) FROM sample_codes');
    const count = parseInt(countResult.rows[0].count);
    
    console.log(`\n✓ Seed complete! ${count} sample codes in database`);

    // Show summary by language
    const summaryResult = await pool.query(`
      SELECT language, COUNT(*) as count
      FROM sample_codes
      GROUP BY language
      ORDER BY count DESC
    `);

    console.log('\nSummary by language:');
    summaryResult.rows.forEach(row => {
      console.log(`  ${row.language}: ${row.count}`);
    });

  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run seed if called directly
if (require.main === module) {
  seed()
    .then(() => {
      console.log('\n✓ Seed script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n✗ Seed script failed:', error);
      process.exit(1);
    });
}

export { seed };
