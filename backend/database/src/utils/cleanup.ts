/**
 * Database cleanup utilities
 */

import { DatabaseClient } from '../database-client';
import { CleanupResult } from '../types';

export class CleanupService {
  constructor(private db: DatabaseClient) {}

  /**
   * Run the cleanup function to remove old data
   */
  async cleanupOldData(): Promise<CleanupResult> {
    const query = 'SELECT * FROM cleanup_old_data()';
    const result = await this.db.query<CleanupResult>(query);
    
    return result.rows[0] || {
      deleted_analyses: 0,
      deleted_sessions: 0,
      deleted_connections: 0,
    };
  }

  /**
   * Get recent analyses for a session using the database function
   */
  async getRecentAnalyses(sessionId: string, limit: number = 10) {
    const query = 'SELECT * FROM get_recent_analyses($1, $2)';
    const result = await this.db.query(query, [sessionId, limit]);
    return result.rows;
  }

  /**
   * Get analysis statistics using the database function
   */
  async getAnalysisStats(sessionId: string) {
    const query = 'SELECT * FROM get_analysis_stats($1)';
    const result = await this.db.query(query, [sessionId]);
    return result.rows[0] || null;
  }
}
