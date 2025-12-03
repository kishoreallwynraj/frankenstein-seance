/**
 * Database service for PostgreSQL interactions
 */

import { Pool, PoolClient } from 'pg';
import { DatabaseConfig, AnalysisResult } from '../types';

export class DatabaseService {
  private pool: Pool;

  constructor(config: DatabaseConfig) {
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
      // Enable SSL for RDS connections
      ssl: config.ssl !== false ? {
        rejectUnauthorized: false // RDS uses self-signed certificates
      } : false
    });
  }

  /**
   * Store analysis result in database
   * Returns the generated analysis ID
   */
  async storeAnalysis(result: AnalysisResult): Promise<number> {
    const client = await this.pool.connect();
    
    try {
      const query = `
        INSERT INTO analyses (
          session_id,
          filename,
          language,
          code_content,
          file_size,
          initial_analysis,
          persona_responses,
          synthesis,
          status,
          processing_time_ms,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id
      `;

      // Calculate file size (use 1 as placeholder if code_content is empty)
      const fileSize = result.code_content ? Buffer.byteLength(result.code_content, 'utf8') : 1;
      
      const values = [
        result.sessionId,
        result.filename,
        result.language,
        result.code_content || '', // code_content will be encrypted separately
        fileSize,
        JSON.stringify(result.initialAnalysis),
        JSON.stringify(result.personaResponses),
        JSON.stringify(result.synthesis),
        result.status,
        result.processingTimeMs,
        result.createdAt
      ];

      const queryResult = await client.query(query, values);
      return queryResult.rows[0].id;
    } finally {
      client.release();
    }
  }

  /**
   * Get analysis by ID
   */
  async getAnalysis(analysisId: string): Promise<AnalysisResult | null> {
    const client = await this.pool.connect();
    
    try {
      const query = 'SELECT * FROM analyses WHERE id = $1';
      const result = await client.query(query, [analysisId]);

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        analysisId: row.id,
        sessionId: row.session_id,
        filename: row.filename,
        language: row.language,
        initialAnalysis: row.initial_analysis,
        personaResponses: row.persona_responses,
        polyglotInsights: [],
        synthesis: row.synthesis,
        status: row.status,
        processingTimeMs: row.processing_time_ms,
        createdAt: row.created_at
      };
    } finally {
      client.release();
    }
  }

  /**
   * Get user's analysis history
   */
  async getAnalysisHistory(sessionId: string, limit: number = 10): Promise<AnalysisResult[]> {
    const client = await this.pool.connect();
    
    try {
      const query = `
        SELECT * FROM analyses 
        WHERE session_id = $1 
        ORDER BY created_at DESC 
        LIMIT $2
      `;
      const result = await client.query(query, [sessionId, limit]);

      return result.rows.map(row => ({
        analysisId: row.id,
        sessionId: row.session_id,
        filename: row.filename,
        language: row.language,
        initialAnalysis: row.initial_analysis,
        personaResponses: row.persona_responses,
        polyglotInsights: [],
        synthesis: row.synthesis,
        status: row.status,
        processingTimeMs: row.processing_time_ms,
        createdAt: row.created_at
      }));
    } finally {
      client.release();
    }
  }

  /**
   * Update analysis status
   */
  async updateAnalysisStatus(analysisId: string | number, status: string, errorMessage?: string): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      const query = errorMessage
        ? 'UPDATE analyses SET status = $1, error_message = $2 WHERE id = $3'
        : 'UPDATE analyses SET status = $1 WHERE id = $2';

      const values = errorMessage
        ? [status, errorMessage, analysisId]
        : [status, analysisId];

      await client.query(query, values);
    } finally {
      client.release();
    }
  }

  /**
   * Get sample code by ID
   */
  async getSampleCode(sampleId: number): Promise<{ code_content: string } | null> {
    const client = await this.pool.connect();
    
    try {
      const query = 'SELECT code_content FROM sample_codes WHERE id = $1 AND is_active = true';
      const result = await client.query(query, [sampleId]);

      if (result.rows.length === 0) {
        return null;
      }

      return { code_content: result.rows[0].code_content };
    } finally {
      client.release();
    }
  }

  /**
   * Ensure session exists in database (create if not exists)
   */
  async ensureSession(sessionId: string): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      const query = `
        INSERT INTO sessions (session_id, created_at, last_accessed)
        VALUES ($1, NOW(), NOW())
        ON CONFLICT (session_id) DO UPDATE
        SET last_accessed = NOW()
      `;
      await client.query(query, [sessionId]);
    } finally {
      client.release();
    }
  }

  /**
   * Close database connection pool
   */
  async close(): Promise<void> {
    await this.pool.end();
  }
}
