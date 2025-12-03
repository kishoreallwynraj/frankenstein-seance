/**
 * Analysis repository for CRUD operations
 */

import { DatabaseClient } from '../database-client';
import {
  Analysis,
  CreateAnalysisInput,
  UpdateAnalysisInput,
  AnalysisQueryParams,
  AnalysisSummary,
  AnalysisStats,
} from '../types';
import { getEncryptionService } from '../utils/encryption';

export class AnalysisRepository {
  constructor(private db: DatabaseClient) {}

  /**
   * Create a new analysis
   */
  async create(input: CreateAnalysisInput): Promise<Analysis> {
    // Encrypt code content before storing
    const encryptionService = getEncryptionService();
    const encryptedCode = await encryptionService.encrypt(input.code_content);

    const query = `
      INSERT INTO analyses (
        session_id, filename, language, code_content, file_size, status, queued_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING 
        id, session_id, filename, language, code_content, file_size,
        initial_analysis, persona_responses, synthesis, status,
        error_message, processing_time_ms, created_at, queued_at, completed_at
    `;

    const values = [
      input.session_id,
      input.filename,
      input.language,
      encryptedCode, // Store encrypted code
      input.file_size,
      input.status || 'queued',
      input.queued_at || new Date(),
    ];

    const result = await this.db.query<Analysis>(query, values);
    const analysis = result.rows[0];
    
    // Decrypt code content before returning
    analysis.code_content = await encryptionService.decrypt(analysis.code_content);
    
    return analysis;
  }

  /**
   * Get analysis by ID
   */
  async findById(id: number, sessionId?: string): Promise<Analysis | null> {
    let query = `
      SELECT 
        id, session_id, filename, language, code_content, file_size,
        initial_analysis, persona_responses, synthesis, status,
        error_message, processing_time_ms, created_at, queued_at, completed_at
      FROM analyses
      WHERE id = $1
    `;

    const params: any[] = [id];

    if (sessionId) {
      query += ' AND session_id = $2';
      params.push(sessionId);
    }

    const result = await this.db.query<Analysis>(query, params);
    const analysis = result.rows[0];
    
    if (!analysis) {
      return null;
    }
    
    // Decrypt code content before returning
    const encryptionService = getEncryptionService();
    analysis.code_content = await encryptionService.decrypt(analysis.code_content);
    
    return analysis;
  }

  /**
   * Update analysis
   */
  async update(id: number, input: UpdateAnalysisInput): Promise<Analysis | null> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (input.initial_analysis !== undefined) {
      updates.push(`initial_analysis = $${paramIndex++}`);
      values.push(JSON.stringify(input.initial_analysis));
    }

    if (input.persona_responses !== undefined) {
      updates.push(`persona_responses = $${paramIndex++}`);
      values.push(JSON.stringify(input.persona_responses));
    }

    if (input.synthesis !== undefined) {
      updates.push(`synthesis = $${paramIndex++}`);
      values.push(JSON.stringify(input.synthesis));
    }

    if (input.status !== undefined) {
      updates.push(`status = $${paramIndex++}`);
      values.push(input.status);
    }

    if (input.error_message !== undefined) {
      updates.push(`error_message = $${paramIndex++}`);
      values.push(input.error_message);
    }

    if (input.processing_time_ms !== undefined) {
      updates.push(`processing_time_ms = $${paramIndex++}`);
      values.push(input.processing_time_ms);
    }

    if (input.queued_at !== undefined) {
      updates.push(`queued_at = $${paramIndex++}`);
      values.push(input.queued_at);
    }

    if (input.completed_at !== undefined) {
      updates.push(`completed_at = $${paramIndex++}`);
      values.push(input.completed_at);
    }

    if (updates.length === 0) {
      return await this.findById(id);
    }

    values.push(id);

    const query = `
      UPDATE analyses
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING 
        id, session_id, filename, language, code_content, file_size,
        initial_analysis, persona_responses, synthesis, status,
        error_message, processing_time_ms, created_at, queued_at, completed_at
    `;

    const result = await this.db.query<Analysis>(query, values);
    const analysis = result.rows[0];
    
    if (!analysis) {
      return null;
    }
    
    // Decrypt code content before returning
    const encryptionService = getEncryptionService();
    analysis.code_content = await encryptionService.decrypt(analysis.code_content);
    
    return analysis;
  }

  /**
   * Query analyses with filters
   */
  async query(params: AnalysisQueryParams): Promise<{ analyses: Analysis[]; total: number }> {
    const conditions: string[] = ['session_id = $1'];
    const values: any[] = [params.session_id];
    let paramIndex = 2;

    if (params.language) {
      conditions.push(`language = $${paramIndex++}`);
      values.push(params.language);
    }

    if (params.status) {
      conditions.push(`status = $${paramIndex++}`);
      values.push(params.status);
    }

    if (params.start_date) {
      conditions.push(`created_at >= $${paramIndex++}`);
      values.push(params.start_date);
    }

    if (params.end_date) {
      conditions.push(`created_at <= $${paramIndex++}`);
      values.push(params.end_date);
    }

    const whereClause = conditions.join(' AND ');

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM analyses WHERE ${whereClause}`;
    const countResult = await this.db.query<{ total: string }>(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // Get paginated results
    const limit = params.limit || 10;
    const offset = params.offset || 0;

    const dataQuery = `
      SELECT 
        id, session_id, filename, language, code_content, file_size,
        initial_analysis, persona_responses, synthesis, status,
        error_message, processing_time_ms, created_at, queued_at, completed_at
      FROM analyses
      WHERE ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(limit, offset);

    const result = await this.db.query<Analysis>(dataQuery, values);

    // Decrypt code content for all analyses
    const encryptionService = getEncryptionService();
    const analyses = await Promise.all(
      result.rows.map(async (analysis) => {
        analysis.code_content = await encryptionService.decrypt(analysis.code_content);
        return analysis;
      })
    );

    return {
      analyses,
      total,
    };
  }

  /**
   * Get analysis summaries (without code content)
   */
  async getSummaries(sessionId: string, limit: number = 10): Promise<AnalysisSummary[]> {
    const query = `
      SELECT 
        id, session_id, filename, language, file_size, status,
        processing_time_ms, created_at, queued_at, completed_at,
        COALESCE(jsonb_array_length(initial_analysis->'issues'), 0) as issue_count,
        COALESCE(jsonb_array_length(persona_responses), 0) as persona_count,
        synthesis->>'summary' as synthesis_summary
      FROM analyses
      WHERE session_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `;

    const result = await this.db.query<AnalysisSummary>(query, [sessionId, limit]);
    return result.rows;
  }

  /**
   * Get analysis statistics for a session
   */
  async getStats(sessionId: string): Promise<AnalysisStats | null> {
    const query = `
      SELECT 
        COUNT(*)::INTEGER as total_analyses,
        ARRAY_AGG(DISTINCT language) as languages_analyzed,
        AVG(processing_time_ms)::INTEGER as avg_processing_time_ms,
        SUM(COALESCE(jsonb_array_length(initial_analysis->'issues'), 0))::INTEGER as total_issues_found
      FROM analyses
      WHERE session_id = $1 AND status = 'complete'
    `;

    const result = await this.db.query<AnalysisStats>(query, [sessionId]);
    return result.rows[0] || null;
  }

  /**
   * Delete analysis
   */
  async delete(id: number, sessionId?: string): Promise<boolean> {
    let query = 'DELETE FROM analyses WHERE id = $1';
    const params: any[] = [id];

    if (sessionId) {
      query += ' AND session_id = $2';
      params.push(sessionId);
    }

    const result = await this.db.query(query, params);
    return (result.rowCount || 0) > 0;
  }

  /**
   * Delete all analyses for a session
   */
  async deleteBySession(sessionId: string): Promise<number> {
    const query = 'DELETE FROM analyses WHERE session_id = $1';
    const result = await this.db.query(query, [sessionId]);
    return result.rowCount || 0;
  }

  /**
   * Delete old analyses (older than 30 days)
   */
  async deleteOldAnalyses(): Promise<number> {
    const query = `DELETE FROM analyses WHERE created_at < NOW() - INTERVAL '30 days'`;
    const result = await this.db.query(query);
    return result.rowCount || 0;
  }
}
