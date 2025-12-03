/**
 * WebSocket connection repository for managing active connections
 */

import { DatabaseClient } from '../database-client';
import { WebSocketConnection } from '../types';

export class WebSocketRepository {
  constructor(private db: DatabaseClient) {}

  /**
   * Register a new WebSocket connection
   */
  async create(
    connectionId: string,
    sessionId?: string,
    analysisId?: number
  ): Promise<WebSocketConnection> {
    const query = `
      INSERT INTO websocket_connections (connection_id, session_id, analysis_id)
      VALUES ($1, $2, $3)
      RETURNING connection_id, session_id, analysis_id, connected_at, last_ping
    `;

    const result = await this.db.query<WebSocketConnection>(query, [
      connectionId,
      sessionId,
      analysisId,
    ]);
    return result.rows[0];
  }

  /**
   * Get connection by ID
   */
  async findById(connectionId: string): Promise<WebSocketConnection | null> {
    const query = `
      SELECT connection_id, session_id, analysis_id, connected_at, last_ping
      FROM websocket_connections
      WHERE connection_id = $1
    `;

    const result = await this.db.query<WebSocketConnection>(query, [connectionId]);
    return result.rows[0] || null;
  }

  /**
   * Get all connections for a session
   */
  async findBySession(sessionId: string): Promise<WebSocketConnection[]> {
    const query = `
      SELECT connection_id, session_id, analysis_id, connected_at, last_ping
      FROM websocket_connections
      WHERE session_id = $1
      ORDER BY connected_at DESC
    `;

    const result = await this.db.query<WebSocketConnection>(query, [sessionId]);
    return result.rows;
  }

  /**
   * Get all connections for an analysis
   */
  async findByAnalysis(analysisId: number): Promise<WebSocketConnection[]> {
    const query = `
      SELECT connection_id, session_id, analysis_id, connected_at, last_ping
      FROM websocket_connections
      WHERE analysis_id = $1
      ORDER BY connected_at DESC
    `;

    const result = await this.db.query<WebSocketConnection>(query, [analysisId]);
    return result.rows;
  }

  /**
   * Update last ping time
   */
  async updatePing(connectionId: string): Promise<boolean> {
    const query = `
      UPDATE websocket_connections
      SET last_ping = CURRENT_TIMESTAMP
      WHERE connection_id = $1
    `;

    const result = await this.db.query(query, [connectionId]);
    return (result.rowCount || 0) > 0;
  }

  /**
   * Update analysis ID for a connection
   */
  async updateAnalysisId(connectionId: string, analysisId: number): Promise<boolean> {
    const query = `
      UPDATE websocket_connections
      SET analysis_id = $1
      WHERE connection_id = $2
    `;

    const result = await this.db.query(query, [analysisId, connectionId]);
    return (result.rowCount || 0) > 0;
  }

  /**
   * Delete connection
   */
  async delete(connectionId: string): Promise<boolean> {
    const query = 'DELETE FROM websocket_connections WHERE connection_id = $1';
    const result = await this.db.query(query, [connectionId]);
    return (result.rowCount || 0) > 0;
  }

  /**
   * Delete stale connections (not pinged in last hour)
   */
  async deleteStaleConnections(): Promise<number> {
    const query = `
      DELETE FROM websocket_connections
      WHERE last_ping < NOW() - INTERVAL '1 hour'
    `;

    const result = await this.db.query(query);
    return result.rowCount || 0;
  }

  /**
   * Get active connection count
   */
  async getActiveCount(): Promise<number> {
    const query = `
      SELECT COUNT(*)::INTEGER as count
      FROM websocket_connections
      WHERE last_ping > NOW() - INTERVAL '5 minutes'
    `;

    const result = await this.db.query<{ count: number }>(query);
    return result.rows[0]?.count || 0;
  }
}
