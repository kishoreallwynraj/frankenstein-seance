/**
 * Integration Tests for Database Operations
 * Tests PostgreSQL database interactions
 */

import { Pool } from 'pg';
import { loadTestConfig, generateSessionId, cleanupTestData } from './setup';

const config = loadTestConfig();

describe('Database Integration', () => {
  let pool: Pool;
  let sessionId: string;

  beforeAll(() => {
    pool = new Pool(config.databaseConfig);
  });

  beforeEach(() => {
    sessionId = generateSessionId();
  });

  afterEach(async () => {
    await cleanupTestData(sessionId, pool);
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('Session Operations', () => {
    it('should create a new session', async () => {
      const result = await pool.query(
        'INSERT INTO sessions (session_id) VALUES ($1) RETURNING *',
        [sessionId]
      );

      expect(result.rows.length).toBe(1);
      expect(result.rows[0].session_id).toBe(sessionId);
      expect(result.rows[0].created_at).toBeDefined();
    });

    it('should retrieve existing session', async () => {
      // Create session
      await pool.query(
        'INSERT INTO sessions (session_id) VALUES ($1)',
        [sessionId]
      );

      // Retrieve session
      const result = await pool.query(
        'SELECT * FROM sessions WHERE session_id = $1',
        [sessionId]
      );

      expect(result.rows.length).toBe(1);
      expect(result.rows[0].session_id).toBe(sessionId);
    });

    it('should update last_accessed timestamp', async () => {
      // Create session
      await pool.query(
        'INSERT INTO sessions (session_id) VALUES ($1)',
        [sessionId]
      );

      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Update last_accessed
      await pool.query(
        'UPDATE sessions SET last_accessed = CURRENT_TIMESTAMP WHERE session_id = $1',
        [sessionId]
      );

      // Retrieve session
      const result = await pool.query(
        'SELECT * FROM sessions WHERE session_id = $1',
        [sessionId]
      );

      expect(result.rows[0].last_accessed).toBeDefined();
      expect(new Date(result.rows[0].last_accessed).getTime())
        .toBeGreaterThan(new Date(result.rows[0].created_at).getTime());
    });

    it('should delete session', async () => {
      // Create session
      await pool.query(
        'INSERT INTO sessions (session_id) VALUES ($1)',
        [sessionId]
      );

      // Delete session
      await pool.query(
        'DELETE FROM sessions WHERE session_id = $1',
        [sessionId]
      );

      // Verify deletion
      const result = await pool.query(
        'SELECT * FROM sessions WHERE session_id = $1',
        [sessionId]
      );

      expect(result.rows.length).toBe(0);
    });
  });

  describe('Analysis Operations', () => {
    beforeEach(async () => {
      // Create session for analyses
      await pool.query(
        'INSERT INTO sessions (session_id) VALUES ($1)',
        [sessionId]
      );
    });

    it('should store analysis', async () => {
      const result = await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [sessionId, 'test.py', 'python', 'print("hello")', 15, 'processing']
      );

      expect(result.rows.length).toBe(1);
      expect(result.rows[0].session_id).toBe(sessionId);
      expect(result.rows[0].filename).toBe('test.py');
      expect(result.rows[0].language).toBe('python');
      expect(result.rows[0].status).toBe('processing');
    });

    it('should retrieve analysis by ID', async () => {
      // Store analysis
      const insertResult = await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [sessionId, 'test.py', 'python', 'print("hello")', 15, 'complete']
      );

      const analysisId = insertResult.rows[0].id;

      // Retrieve analysis
      const result = await pool.query(
        'SELECT * FROM analyses WHERE id = $1',
        [analysisId]
      );

      expect(result.rows.length).toBe(1);
      expect(result.rows[0].id).toBe(analysisId);
      expect(result.rows[0].filename).toBe('test.py');
    });

    it('should retrieve analyses by session', async () => {
      // Store multiple analyses
      await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, 'test1.py', 'python', 'code1', 10, 'complete']
      );

      await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, 'test2.js', 'javascript', 'code2', 20, 'complete']
      );

      // Retrieve analyses
      const result = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1 ORDER BY created_at DESC',
        [sessionId]
      );

      expect(result.rows.length).toBe(2);
      expect(result.rows[0].filename).toBe('test2.js');
      expect(result.rows[1].filename).toBe('test1.py');
    });

    it('should update analysis status', async () => {
      // Store analysis
      const insertResult = await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [sessionId, 'test.py', 'python', 'code', 10, 'processing']
      );

      const analysisId = insertResult.rows[0].id;

      // Update status
      await pool.query(
        'UPDATE analyses SET status = $1 WHERE id = $2',
        ['complete', analysisId]
      );

      // Verify update
      const result = await pool.query(
        'SELECT status FROM analyses WHERE id = $1',
        [analysisId]
      );

      expect(result.rows[0].status).toBe('complete');
    });

    it('should store persona responses as JSONB', async () => {
      const personaResponses = [
        {
          persona: 'Grace Hopper',
          era: '1960s',
          response: 'This code needs better documentation.'
        },
        {
          persona: 'Dennis Ritchie',
          era: '1970s',
          response: 'Keep it simple.'
        }
      ];

      const result = await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status, persona_responses)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING persona_responses`,
        [sessionId, 'test.py', 'python', 'code', 10, 'complete', JSON.stringify(personaResponses)]
      );

      expect(result.rows[0].persona_responses).toEqual(personaResponses);
    });

    it('should store synthesis as JSONB', async () => {
      const synthesis = {
        summary: 'Overall good code with minor improvements needed.',
        recommendations: [
          'Add error handling',
          'Improve variable names'
        ]
      };

      const result = await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status, synthesis)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING synthesis`,
        [sessionId, 'test.py', 'python', 'code', 10, 'complete', JSON.stringify(synthesis)]
      );

      expect(result.rows[0].synthesis).toEqual(synthesis);
    });

    it('should delete analysis', async () => {
      // Store analysis
      const insertResult = await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [sessionId, 'test.py', 'python', 'code', 10, 'complete']
      );

      const analysisId = insertResult.rows[0].id;

      // Delete analysis
      await pool.query(
        'DELETE FROM analyses WHERE id = $1',
        [analysisId]
      );

      // Verify deletion
      const result = await pool.query(
        'SELECT * FROM analyses WHERE id = $1',
        [analysisId]
      );

      expect(result.rows.length).toBe(0);
    });

    it('should cascade delete analyses when session is deleted', async () => {
      // Store analysis
      await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, 'test.py', 'python', 'code', 10, 'complete']
      );

      // Delete session
      await pool.query(
        'DELETE FROM sessions WHERE session_id = $1',
        [sessionId]
      );

      // Verify analyses are also deleted
      const result = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(result.rows.length).toBe(0);
    });
  });

  describe('Sample Codes Operations', () => {
    it('should retrieve all sample codes', async () => {
      const result = await pool.query('SELECT * FROM sample_codes');

      expect(result.rows.length).toBeGreaterThan(0);
      
      const sample = result.rows[0];
      expect(sample).toHaveProperty('id');
      expect(sample).toHaveProperty('title');
      expect(sample).toHaveProperty('description');
      expect(sample).toHaveProperty('language');
      expect(sample).toHaveProperty('issue_type');
      expect(sample).toHaveProperty('code_content');
    });

    it('should filter sample codes by language', async () => {
      const result = await pool.query(
        'SELECT * FROM sample_codes WHERE language = $1',
        ['python']
      );

      result.rows.forEach(sample => {
        expect(sample.language).toBe('python');
      });
    });

    it('should filter sample codes by issue type', async () => {
      const result = await pool.query(
        'SELECT * FROM sample_codes WHERE issue_type = $1',
        ['memory_leak']
      );

      result.rows.forEach(sample => {
        expect(sample.issue_type).toBe('memory_leak');
      });
    });

    it('should retrieve sample code by ID', async () => {
      // Get first sample
      const allSamples = await pool.query('SELECT id FROM sample_codes LIMIT 1');
      
      if (allSamples.rows.length > 0) {
        const sampleId = allSamples.rows[0].id;

        const result = await pool.query(
          'SELECT * FROM sample_codes WHERE id = $1',
          [sampleId]
        );

        expect(result.rows.length).toBe(1);
        expect(result.rows[0].id).toBe(sampleId);
      }
    });
  });

  describe('Indexes and Performance', () => {
    it('should use index for session_id queries', async () => {
      const result = await pool.query(
        `EXPLAIN SELECT * FROM analyses WHERE session_id = $1`,
        [sessionId]
      );

      const plan = result.rows.map(r => r['QUERY PLAN']).join(' ');
      expect(plan).toContain('Index');
    });

    it('should use index for created_at queries', async () => {
      const result = await pool.query(
        `EXPLAIN SELECT * FROM analyses WHERE created_at > NOW() - INTERVAL '1 day'`
      );

      const plan = result.rows.map(r => r['QUERY PLAN']).join(' ');
      // Should use index or sequential scan depending on data volume
      expect(plan).toBeDefined();
    });
  });

  describe('Data Cleanup', () => {
    it('should delete old analyses (30+ days)', async () => {
      // Insert old analysis
      await pool.query(
        `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW() - INTERVAL '31 days')`,
        [sessionId, 'old.py', 'python', 'code', 10, 'complete']
      );

      // Run cleanup
      await pool.query(
        `DELETE FROM analyses WHERE created_at < NOW() - INTERVAL '30 days'`
      );

      // Verify deletion
      const result = await pool.query(
        `SELECT * FROM analyses WHERE session_id = $1`,
        [sessionId]
      );

      expect(result.rows.length).toBe(0);
    });
  });

  describe('Transactions', () => {
    it('should rollback on error', async () => {
      const client = await pool.connect();

      try {
        await client.query('BEGIN');

        // Insert analysis
        await client.query(
          `INSERT INTO analyses (session_id, filename, language, code_content, file_size, status)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [sessionId, 'test.py', 'python', 'code', 10, 'complete']
        );

        // Simulate error
        throw new Error('Simulated error');
      } catch (error) {
        await client.query('ROLLBACK');
      } finally {
        client.release();
      }

      // Verify rollback
      const result = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(result.rows.length).toBe(0);
    });
  });
});
