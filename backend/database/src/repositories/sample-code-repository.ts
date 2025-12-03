/**
 * Sample code repository for CRUD operations
 */

import { DatabaseClient } from '../database-client';
import { SampleCode, CreateSampleCodeInput } from '../types';

export class SampleCodeRepository {
  constructor(private db: DatabaseClient) {}

  /**
   * Create a new sample code
   */
  async create(input: CreateSampleCodeInput): Promise<SampleCode> {
    const query = `
      INSERT INTO sample_codes (
        title, description, language, issue_type, code_content, expected_issues
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING 
        id, title, description, language, issue_type, code_content,
        expected_issues, created_at, updated_at, is_active
    `;

    const values = [
      input.title,
      input.description,
      input.language,
      input.issue_type,
      input.code_content,
      input.expected_issues ? JSON.stringify(input.expected_issues) : null,
    ];

    const result = await this.db.query<SampleCode>(query, values);
    return result.rows[0];
  }

  /**
   * Get sample code by ID
   */
  async findById(id: number): Promise<SampleCode | null> {
    const query = `
      SELECT 
        id, title, description, language, issue_type, code_content,
        expected_issues, created_at, updated_at, is_active
      FROM sample_codes
      WHERE id = $1
    `;

    const result = await this.db.query<SampleCode>(query, [id]);
    return result.rows[0] || null;
  }

  /**
   * Get all active sample codes
   */
  async findAll(activeOnly: boolean = true): Promise<SampleCode[]> {
    let query = `
      SELECT 
        id, title, description, language, issue_type, code_content,
        expected_issues, created_at, updated_at, is_active
      FROM sample_codes
    `;

    if (activeOnly) {
      query += ' WHERE is_active = true';
    }

    query += ' ORDER BY created_at DESC';

    const result = await this.db.query<SampleCode>(query);
    return result.rows;
  }

  /**
   * Get sample codes by language
   */
  async findByLanguage(language: string, activeOnly: boolean = true): Promise<SampleCode[]> {
    let query = `
      SELECT 
        id, title, description, language, issue_type, code_content,
        expected_issues, created_at, updated_at, is_active
      FROM sample_codes
      WHERE language = $1
    `;

    if (activeOnly) {
      query += ' AND is_active = true';
    }

    query += ' ORDER BY created_at DESC';

    const result = await this.db.query<SampleCode>(query, [language]);
    return result.rows;
  }

  /**
   * Get sample codes by issue type
   */
  async findByIssueType(issueType: string, activeOnly: boolean = true): Promise<SampleCode[]> {
    let query = `
      SELECT 
        id, title, description, language, issue_type, code_content,
        expected_issues, created_at, updated_at, is_active
      FROM sample_codes
      WHERE issue_type = $1
    `;

    if (activeOnly) {
      query += ' AND is_active = true';
    }

    query += ' ORDER BY created_at DESC';

    const result = await this.db.query<SampleCode>(query, [issueType]);
    return result.rows;
  }

  /**
   * Update sample code
   */
  async update(id: number, input: Partial<CreateSampleCodeInput>): Promise<SampleCode | null> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (input.title !== undefined) {
      updates.push(`title = $${paramIndex++}`);
      values.push(input.title);
    }

    if (input.description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      values.push(input.description);
    }

    if (input.language !== undefined) {
      updates.push(`language = $${paramIndex++}`);
      values.push(input.language);
    }

    if (input.issue_type !== undefined) {
      updates.push(`issue_type = $${paramIndex++}`);
      values.push(input.issue_type);
    }

    if (input.code_content !== undefined) {
      updates.push(`code_content = $${paramIndex++}`);
      values.push(input.code_content);
    }

    if (input.expected_issues !== undefined) {
      updates.push(`expected_issues = $${paramIndex++}`);
      values.push(JSON.stringify(input.expected_issues));
    }

    if (updates.length === 0) {
      return await this.findById(id);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE sample_codes
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING 
        id, title, description, language, issue_type, code_content,
        expected_issues, created_at, updated_at, is_active
    `;

    const result = await this.db.query<SampleCode>(query, values);
    return result.rows[0] || null;
  }

  /**
   * Activate/deactivate sample code
   */
  async setActive(id: number, isActive: boolean): Promise<boolean> {
    const query = `
      UPDATE sample_codes
      SET is_active = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `;

    const result = await this.db.query(query, [isActive, id]);
    return (result.rowCount || 0) > 0;
  }

  /**
   * Delete sample code
   */
  async delete(id: number): Promise<boolean> {
    const query = 'DELETE FROM sample_codes WHERE id = $1';
    const result = await this.db.query(query, [id]);
    return (result.rowCount || 0) > 0;
  }

  /**
   * Get sample code count by language
   */
  async getCountByLanguage(): Promise<{ language: string; count: number }[]> {
    const query = `
      SELECT language, COUNT(*)::INTEGER as count
      FROM sample_codes
      WHERE is_active = true
      GROUP BY language
      ORDER BY count DESC
    `;

    const result = await this.db.query<{ language: string; count: number }>(query);
    return result.rows;
  }
}
