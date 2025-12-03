/**
 * Database access layer for Frankenstein's Séance
 * 
 * This module provides a centralized database access layer with:
 * - Connection pooling
 * - CRUD operations for sessions, analyses, and sample codes
 * - Transaction support
 * - Error handling
 * - Query utilities
 */

export * from './types';
export * from './database-client';
export * from './repositories/session-repository';
export * from './repositories/analysis-repository';
export * from './repositories/sample-code-repository';
export * from './repositories/websocket-repository';
export * from './utils/cleanup';
export * from './utils/encryption';

import { DatabaseClient } from './database-client';
import { SessionRepository } from './repositories/session-repository';
import { AnalysisRepository } from './repositories/analysis-repository';
import { SampleCodeRepository } from './repositories/sample-code-repository';
import { WebSocketRepository } from './repositories/websocket-repository';
import { CleanupService } from './utils/cleanup';
import { DatabaseConfig } from './types';

/**
 * Database service that provides access to all repositories
 */
export class Database {
  public client: DatabaseClient;
  public sessions: SessionRepository;
  public analyses: AnalysisRepository;
  public sampleCodes: SampleCodeRepository;
  public websockets: WebSocketRepository;
  public cleanup: CleanupService;

  constructor(config: DatabaseConfig) {
    this.client = new DatabaseClient(config);
    this.sessions = new SessionRepository(this.client);
    this.analyses = new AnalysisRepository(this.client);
    this.sampleCodes = new SampleCodeRepository(this.client);
    this.websockets = new WebSocketRepository(this.client);
    this.cleanup = new CleanupService(this.client);
  }

  /**
   * Initialize database connection
   */
  async connect(): Promise<void> {
    await this.client.connect();
  }

  /**
   * Check database health
   */
  isHealthy(): boolean {
    return this.client.isHealthy();
  }

  /**
   * Get connection pool statistics
   */
  getPoolStats() {
    return this.client.getPoolStats();
  }

  /**
   * Close all database connections
   */
  async close(): Promise<void> {
    await this.client.close();
  }
}

/**
 * Create a database instance from environment variables
 * Supports both RDS_* and DB_* environment variable naming conventions
 */
export function createDatabaseFromEnv(): Database {
  const config: DatabaseConfig = {
    host: process.env.DB_HOST || process.env.RDS_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || process.env.RDS_PORT || '5432'),
    database: process.env.DB_NAME || process.env.RDS_DATABASE || 'frankenstein_seance',
    user: process.env.DB_USER || process.env.RDS_USER || 'postgres',
    password: process.env.DB_PASSWORD || process.env.RDS_PASSWORD || '',
    max: parseInt(process.env.DB_POOL_MAX || '10'),
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
    connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '2000'),
  };

  return new Database(config);
}

/**
 * Create a database instance from AWS Secrets Manager
 * Requires AWS SDK to be available and DB_SECRET_ARN environment variable
 */
export async function createDatabaseFromSecrets(): Promise<Database> {
  const secretArn = process.env.DB_SECRET_ARN;
  
  if (!secretArn) {
    throw new Error('DB_SECRET_ARN environment variable is required');
  }

  try {
    // Dynamically import AWS SDK to avoid bundling issues
    const { SecretsManagerClient, GetSecretValueCommand } = await import('@aws-sdk/client-secrets-manager');
    
    const client = new SecretsManagerClient({ region: process.env.AWS_REGION || 'us-east-1' });
    const response = await client.send(new GetSecretValueCommand({ SecretId: secretArn }));
    
    if (!response.SecretString) {
      throw new Error('Secret value is empty');
    }

    const secret = JSON.parse(response.SecretString);
    
    const config: DatabaseConfig = {
      host: process.env.DB_HOST || process.env.RDS_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || process.env.RDS_PORT || '5432'),
      database: process.env.DB_NAME || process.env.RDS_DATABASE || 'frankenstein_seance',
      user: secret.username,
      password: secret.password,
      max: parseInt(process.env.DB_POOL_MAX || '10'),
      idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
      connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '2000'),
      ssl: { rejectUnauthorized: false }, // Enable SSL for RDS connections
    };

    console.log('Database config (password hidden):', { ...config, password: '***' });

    return new Database(config);
  } catch (error) {
    console.error('Failed to create database from secrets:', error);
    throw error;
  }
}
