/**
 * Session repository for CRUD operations
 */

import { DatabaseClient } from '../database-client';
import { Session } from '../types';

export class SessionRepository {
  constructor(private db: DatabaseClient) {}

  /**
   * Create a new session
   */
  async create(userAgent?: string, ipAddress?: string): Promise<Session> {
    const query = `
      INSERT INTO sessions (user_agent, ip_address)
      VALUES ($1, $2)
      RETURNING session_id, created_at, last_accessed, user_agent, ip_address
    `;

    const result = await this.db.query<Session>(query, [userAgent, ipAddress]);
    return result.rows[0];
  }

  /**
   * Get session by ID
   */
  async findById(sessionId: string): Promise<Session | null> {
    const query = `
      SELECT session_id, created_at, last_accessed, user_agent, ip_address
      FROM sessions
      WHERE session_id = $1
    `;

    const result = await this.db.query<Session>(query, [sessionId]);
    return result.rows[0] || null;
  }

  /**
   * Update session last accessed time
   */
  async updateLastAccessed(sessionId: string): Promise<void> {
    const query = `
      UPDATE sessions
      SET last_accessed = CURRENT_TIMESTAMP
      WHERE session_id = $1
    `;

    await this.db.query(query, [sessionId]);
  }

  /**
   * Delete session
   */
  async delete(sessionId: string): Promise<boolean> {
    const query = 'DELETE FROM sessions WHERE session_id = $1';
    const result = await this.db.query(query, [sessionId]);
    return (result.rowCount || 0) > 0;
  }

  /**
   * Get or create session
   */
  async getOrCreate(sessionId?: string, userAgent?: string, ipAddress?: string): Promise<Session> {
    if (sessionId) {
      const existing = await this.findById(sessionId);
      if (existing) {
        await this.updateLastAccessed(sessionId);
        return existing;
      }
    }

    return await this.create(userAgent, ipAddress);
  }

  /**
   * Get active sessions (accessed in last 7 days)
   */
  async getActiveSessions(limit: number = 100): Promise<Session[]> {
    const query = `
      SELECT session_id, created_at, last_accessed, user_agent, ip_address
      FROM sessions
      WHERE last_accessed > NOW() - INTERVAL '7 days'
      ORDER BY last_accessed DESC
      LIMIT $1
    `;

    const result = await this.db.query<Session>(query, [limit]);
    return result.rows;
  }

  /**
   * Delete old sessions (not accessed in 30 days)
   */
  async deleteOldSessions(): Promise<number> {
    const query = `
      DELETE FROM sessions
      WHERE last_accessed < NOW() - INTERVAL '30 days'
      AND NOT EXISTS (
        SELECT 1 FROM analyses WHERE analyses.session_id = sessions.session_id
      )
    `;

    const result = await this.db.query(query);
    return result.rowCount || 0;
  }
}
