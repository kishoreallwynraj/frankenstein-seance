import { Pool } from 'pg';
import { KMSClient, DecryptCommand } from '@aws-sdk/client-kms';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { Analysis, HistoryQueryParams } from './types';

interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export class DatabaseClient {
  private pool: Pool | null = null;
  private kmsClient: KMSClient;
  private dbConfigPromise: Promise<DatabaseConfig> | null = null;

  constructor() {
    this.kmsClient = new KMSClient({ region: process.env.AWS_REGION || 'us-east-1' });
  }

  /**
   * Get database configuration from Secrets Manager
   */
  private async getDatabaseConfig(): Promise<DatabaseConfig> {
    if (!this.dbConfigPromise) {
      this.dbConfigPromise = this.fetchDatabaseConfig();
    }
    return this.dbConfigPromise;
  }

  private async fetchDatabaseConfig(): Promise<DatabaseConfig> {
    const secretArn = process.env.DB_SECRET_ARN;
    if (!secretArn) {
      throw new Error('DB_SECRET_ARN environment variable not set');
    }

    const client = new SecretsManagerClient({});
    const command = new GetSecretValueCommand({ SecretId: secretArn });

    try {
      const response = await client.send(command);
      if (!response.SecretString) {
        throw new Error('Secret value is empty');
      }

      const secret = JSON.parse(response.SecretString);
      console.log('Retrieved database credentials from Secrets Manager');

      return {
        host: secret.host,
        port: secret.port || 5432,
        database: secret.dbname || secret.database,
        user: secret.username || secret.user,
        password: secret.password,
      };
    } catch (error) {
      console.error('Failed to fetch database credentials:', error);
      throw error;
    }
  }

  /**
   * Get or create database connection pool
   */
  private async getPool(): Promise<Pool> {
    if (!this.pool) {
      const config = await this.getDatabaseConfig();
      this.pool = new Pool({
        host: config.host,
        port: config.port,
        database: config.database,
        user: config.user,
        password: config.password,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
        ssl: {
          rejectUnauthorized: false // RDS uses self-signed certificates
        }
      });
    }
    return this.pool;
  }

  async getAnalyses(params: HistoryQueryParams): Promise<{ analyses: Analysis[]; total: number }> {
    const pool = await this.getPool();
    const { sessionId, page = 1, pageSize = 10, language, startDate, endDate } = params;
    const offset = (page - 1) * pageSize;

    let query = `
      SELECT 
        id, session_id, filename, language, code_content,
        file_size, initial_analysis, persona_responses, synthesis,
        status, error_message, processing_time_ms, created_at
      FROM analyses
      WHERE session_id = $1
    `;

    const queryParams: any[] = [sessionId];
    let paramIndex = 2;

    // Add language filter
    if (language) {
      query += ` AND language = $` + paramIndex;
      queryParams.push(language);
      paramIndex++;
    }

    // Add date range filters
    if (startDate) {
      query += ` AND created_at >= $` + paramIndex;
      queryParams.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      query += ` AND created_at <= $` + paramIndex;
      queryParams.push(endDate);
      paramIndex++;
    }

    // Get total count
    const countQuery = query.replace(
      'SELECT id, session_id, filename, language, code_content, file_size, initial_analysis, persona_responses, synthesis, status, error_message, processing_time_ms, created_at',
      'SELECT COUNT(*) as total'
    );
    console.log('Count query:', countQuery);
    console.log('Query params:', queryParams);
    const countResult = await pool.query(countQuery, queryParams);
    console.log('Count result:', countResult);
    const total = countResult.rows && countResult.rows[0] ? parseInt(countResult.rows[0].total) : 0;

    // Add ordering and pagination
    query += ` ORDER BY created_at DESC LIMIT $` + paramIndex + ` OFFSET $` + (paramIndex + 1);
    queryParams.push(pageSize, offset);

    const result = await pool.query(query, queryParams);

    return {
      analyses: result.rows,
      total
    };
  }

  async getAnalysisById(id: number, sessionId: string): Promise<Analysis | null> {
    const pool = await this.getPool();
    const query = `
      SELECT 
        id, session_id, filename, language, code_content,
        file_size, initial_analysis, persona_responses, synthesis,
        status, error_message, processing_time_ms, created_at
      FROM analyses
      WHERE id = $1 AND session_id = $2
    `;

    const result = await pool.query(query, [id, sessionId]);

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }

  async deleteAllAnalyses(sessionId: string): Promise<number> {
    const pool = await this.getPool();
    const query = 'DELETE FROM analyses WHERE session_id = $1';
    const result = await pool.query(query, [sessionId]);
    return result.rowCount || 0;
  }

  async decryptCode(encryptedCode: string): Promise<string> {
    try {
      const command = new DecryptCommand({
        CiphertextBlob: Buffer.from(encryptedCode, 'base64')
      });

      const response = await this.kmsClient.send(command);
      
      if (!response.Plaintext) {
        throw new Error('Decryption failed: no plaintext returned');
      }

      return new TextDecoder().decode(response.Plaintext);
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt code content');
    }
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
    }
  }
}
