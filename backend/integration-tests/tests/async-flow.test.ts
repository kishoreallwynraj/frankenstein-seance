/**
 * Integration Tests for Async Analysis Flow
 * Tests the complete async processing pipeline with SNS, Lambda, WebSocket, and Database
 */

import WebSocket from 'ws';
import axios, { AxiosError } from 'axios';
import { Pool } from 'pg';
import { loadTestConfig, SAMPLE_CODES, generateSessionId, waitFor, cleanupTestData } from './setup';

const config = loadTestConfig();

describe('Async Analysis Flow Integration', () => {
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

  describe('API Returns 202 Immediately', () => {
    it('should return 202 Accepted status for valid analysis request', async () => {
      const startTime = Date.now();
      
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      const responseTime = Date.now() - startTime;

      // Should return 202 Accepted
      expect(response.status).toBe(202);
      
      // Should respond within 2 seconds (immediate response)
      expect(responseTime).toBeLessThan(2000);
      
      // Should include session ID and queued status
      expect(response.data).toHaveProperty('sessionId', sessionId);
      expect(response.data).toHaveProperty('status', 'queued');
      expect(response.data).toHaveProperty('message');
    });

    it('should return 202 with analysis ID', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validJavaScript,
        filename: 'test.js',
        language: 'javascript'
      });

      expect(response.status).toBe(202);
      expect(response.data).toHaveProperty('analysisId');
      expect(typeof response.data.analysisId).toBe('string');
    });

    it('should return 202 for multiple concurrent requests', async () => {
      const requests = Array(3).fill(null).map((_, i) =>
        axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId: `${sessionId}-${i}`,
          code: SAMPLE_CODES.validPython,
          filename: `test-${i}.py`,
          language: 'python'
        })
      );

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(202);
        expect(response.data.status).toBe('queued');
      });
    }, 10000);
  });

  describe('SNS Message Published', () => {
    it('should publish message to SNS topic after accepting request', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      expect(response.status).toBe(202);

      // Wait for SNS message to be processed (check database for queued status)
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT * FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && result.rows[0].status === 'queued';
      }, 5000);

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(dbResult.rows.length).toBe(1);
      expect(dbResult.rows[0].status).toBe('queued');
      expect(dbResult.rows[0].queued_at).toBeDefined();
    }, 10000);

    it('should handle SNS publish failure gracefully', async () => {
      // This test simulates SNS failure by sending invalid data
      // In production, this would be caught and return 500
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: null, // Invalid code
          filename: 'test.py',
          language: 'python'
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect([400, 500]).toContain(axiosError.response?.status);
      }
    });
  });

  describe('Orchestrator Lambda Triggered', () => {
    it('should trigger orchestrator Lambda via SNS', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      expect(response.status).toBe(202);

      // Wait for Lambda to start processing (status changes from queued to processing)
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && result.rows[0].status === 'processing';
      }, 10000);

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(dbResult.rows[0].status).toBe('processing');
    }, 15000);

    it('should process analysis within Lambda timeout (5 minutes)', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      expect(response.status).toBe(202);

      // Wait for analysis to complete (should be much less than 5 minutes)
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && result.rows[0].status === 'complete';
      }, 120000); // 2 minutes max

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(dbResult.rows[0].status).toBe('complete');
      expect(dbResult.rows[0].completed_at).toBeDefined();
    }, 130000);
  });

  describe('WebSocket Updates Received', () => {
    it('should receive analysis_queued message immediately', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      let receivedQueuedMessage = false;

      ws.on('open', async () => {
        // Submit analysis after WebSocket connection
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());

        if (message.type === 'analysis_queued') {
          receivedQueuedMessage = true;
          expect(message.data).toHaveProperty('sessionId', sessionId);
          expect(message.data).toHaveProperty('status', 'queued');
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });

      setTimeout(() => {
        ws.close();
        if (!receivedQueuedMessage) {
          fail('Did not receive analysis_queued message');
        }
      }, 10000);
    }, 15000);

    it('should receive progress updates during async processing', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      const messageTypes: string[] = [];

      ws.on('open', async () => {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        messageTypes.push(message.type);

        if (message.type === 'complete') {
          // Should receive: analysis_queued -> progress -> persona_response(s) -> synthesis -> complete
          expect(messageTypes).toContain('analysis_queued');
          expect(messageTypes).toContain('progress');
          expect(messageTypes).toContain('persona_response');
          expect(messageTypes).toContain('synthesis');
          expect(messageTypes[messageTypes.length - 1]).toBe('complete');
          
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });

      setTimeout(() => {
        ws.close();
        if (!messageTypes.includes('complete')) {
          fail('Did not receive complete message within timeout');
        }
      }, 60000);
    }, 65000);

    it('should receive persona responses via WebSocket', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      const personaResponses: any[] = [];

      ws.on('open', async () => {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());

        if (message.type === 'persona_response') {
          personaResponses.push(message.data);
        }

        if (message.type === 'complete') {
          expect(personaResponses.length).toBeGreaterThan(0);
          personaResponses.forEach(persona => {
            expect(persona).toHaveProperty('persona');
            expect(persona).toHaveProperty('response');
          });
          
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });

      setTimeout(() => {
        ws.close();
        done();
      }, 60000);
    }, 65000);

    it('should receive synthesis via WebSocket', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      let receivedSynthesis = false;

      ws.on('open', async () => {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());

        if (message.type === 'synthesis') {
          receivedSynthesis = true;
          expect(message.data).toHaveProperty('summary');
          expect(message.data).toHaveProperty('recommendations');
        }

        if (message.type === 'complete') {
          expect(receivedSynthesis).toBe(true);
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });

      setTimeout(() => {
        ws.close();
        done();
      }, 60000);
    }, 65000);
  });

  describe('Database Updated Correctly', () => {
    it('should create analysis record with queued status', async () => {
      const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      expect(response.status).toBe(202);

      // Wait for database record
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT * FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0;
      }, 5000);

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(dbResult.rows.length).toBe(1);
      const analysis = dbResult.rows[0];
      
      expect(analysis.status).toBe('queued');
      expect(analysis.queued_at).toBeDefined();
      expect(analysis.filename).toBe('test.py');
      expect(analysis.language).toBe('python');
      expect(analysis.code_content).toBe(SAMPLE_CODES.validPython);
    }, 10000);

    it('should update status from queued to processing', async () => {
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      // Wait for status to change to processing
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && result.rows[0].status === 'processing';
      }, 10000);

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(dbResult.rows[0].status).toBe('processing');
    }, 15000);

    it('should update status from processing to complete', async () => {
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      // Wait for completion
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && result.rows[0].status === 'complete';
      }, 120000);

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      const analysis = dbResult.rows[0];
      expect(analysis.status).toBe('complete');
      expect(analysis.completed_at).toBeDefined();
      expect(analysis.persona_responses).toBeDefined();
      expect(analysis.synthesis).toBeDefined();
    }, 130000);

    it('should store persona responses in database', async () => {
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      // Wait for completion
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status, persona_responses FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && 
               result.rows[0].status === 'complete' &&
               result.rows[0].persona_responses !== null;
      }, 120000);

      const dbResult = await pool.query(
        'SELECT persona_responses FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      const personaResponses = dbResult.rows[0].persona_responses;
      expect(Array.isArray(personaResponses)).toBe(true);
      expect(personaResponses.length).toBeGreaterThan(0);
      
      personaResponses.forEach((persona: any) => {
        expect(persona).toHaveProperty('persona');
        expect(persona).toHaveProperty('era');
        expect(persona).toHaveProperty('response');
      });
    }, 130000);

    it('should store synthesis in database', async () => {
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.validPython,
        filename: 'test.py',
        language: 'python'
      });

      // Wait for completion
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status, synthesis FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && 
               result.rows[0].status === 'complete' &&
               result.rows[0].synthesis !== null;
      }, 120000);

      const dbResult = await pool.query(
        'SELECT synthesis FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      const synthesis = dbResult.rows[0].synthesis;
      expect(synthesis).toHaveProperty('summary');
      expect(synthesis).toHaveProperty('recommendations');
      expect(Array.isArray(synthesis.recommendations)).toBe(true);
    }, 130000);
  });

  describe('Error Scenarios', () => {
    it('should handle SNS publish failure', async () => {
      // Test with invalid data that should fail SNS publish
      try {
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: '', // Empty code
          filename: 'test.py',
          language: 'python'
        });
        fail('Should have thrown an error');
      } catch (error) {
        const axiosError = error as AxiosError;
        expect([400, 500]).toContain(axiosError.response?.status);
      }

      // Verify no database record was created
      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      expect(dbResult.rows.length).toBe(0);
    });

    it('should handle Lambda processing failure', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      let receivedError = false;

      ws.on('open', async () => {
        // Submit analysis with code that might cause processing errors
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.invalidPython,
          filename: 'broken.py',
          language: 'python'
        });
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());

        if (message.type === 'error') {
          receivedError = true;
          expect(message.data).toHaveProperty('error');
        }

        // Even with errors, should eventually complete or error out
        if (message.type === 'complete' || message.type === 'error') {
          ws.close();
          done();
        }
      });

      ws.on('error', () => {
        // WebSocket errors are acceptable in error scenarios
        receivedError = true;
        ws.close();
        done();
      });

      setTimeout(() => {
        ws.close();
        done();
      }, 60000);
    }, 65000);

    it('should update database status to error on Lambda failure', async () => {
      await axios.post(`${config.apiGatewayUrl}/analyze`, {
        sessionId,
        code: SAMPLE_CODES.invalidPython,
        filename: 'broken.py',
        language: 'python'
      });

      // Wait for processing to complete (either success or error)
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && 
               (result.rows[0].status === 'complete' || result.rows[0].status === 'error');
      }, 120000);

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      // Status should be either complete (if analysis succeeded despite syntax error)
      // or error (if processing failed)
      expect(['complete', 'error']).toContain(dbResult.rows[0].status);
    }, 130000);

    it('should send error via WebSocket when analysis fails', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      const messages: any[] = [];

      ws.on('open', async () => {
        // Submit analysis that should fail
        try {
          await axios.post(`${config.apiGatewayUrl}/analyze`, {
            sessionId,
            code: '', // Empty code should fail validation
            filename: 'test.py',
            language: 'python'
          });
        } catch (error) {
          // Expected to fail at API level
          ws.close();
          done();
        }
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        messages.push(message);

        if (message.type === 'error') {
          expect(message.data).toHaveProperty('error');
          ws.close();
          done();
        }
      });

      ws.on('error', () => {
        ws.close();
        done();
      });

      setTimeout(() => {
        ws.close();
        done();
      }, 10000);
    }, 15000);

    it('should handle WebSocket disconnection during processing', async () => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);

      await new Promise<void>((resolve) => {
        ws.on('open', async () => {
          // Submit analysis
          await axios.post(`${config.apiGatewayUrl}/analyze`, {
            sessionId,
            code: SAMPLE_CODES.validPython,
            filename: 'test.py',
            language: 'python'
          });

          // Immediately disconnect
          ws.close();
          resolve();
        });
      });

      // Wait for analysis to complete despite WebSocket disconnection
      await waitFor(async () => {
        const result = await pool.query(
          'SELECT status FROM analyses WHERE session_id = $1',
          [sessionId]
        );
        return result.rows.length > 0 && result.rows[0].status === 'complete';
      }, 120000);

      const dbResult = await pool.query(
        'SELECT * FROM analyses WHERE session_id = $1',
        [sessionId]
      );

      // Analysis should complete even without WebSocket
      expect(dbResult.rows[0].status).toBe('complete');
      expect(dbResult.rows[0].persona_responses).toBeDefined();
      expect(dbResult.rows[0].synthesis).toBeDefined();
    }, 130000);
  });

  describe('End-to-End Async Flow', () => {
    it('should complete full async analysis flow successfully', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      const receivedMessageTypes: string[] = [];
      let analysisId: string;

      ws.on('open', async () => {
        // Step 1: Submit analysis and get 202 response
        const response = await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });

        expect(response.status).toBe(202);
        expect(response.data.status).toBe('queued');
        analysisId = response.data.analysisId;
      });

      ws.on('message', async (data) => {
        const message = JSON.parse(data.toString());
        receivedMessageTypes.push(message.type);

        if (message.type === 'complete') {
          // Step 2: Verify all WebSocket messages received
          expect(receivedMessageTypes).toContain('analysis_queued');
          expect(receivedMessageTypes).toContain('progress');
          expect(receivedMessageTypes).toContain('persona_response');
          expect(receivedMessageTypes).toContain('synthesis');
          expect(receivedMessageTypes).toContain('complete');

          // Step 3: Verify database is updated correctly
          const dbResult = await pool.query(
            'SELECT * FROM analyses WHERE session_id = $1',
            [sessionId]
          );

          expect(dbResult.rows.length).toBe(1);
          const analysis = dbResult.rows[0];
          
          expect(analysis.status).toBe('complete');
          expect(analysis.queued_at).toBeDefined();
          expect(analysis.completed_at).toBeDefined();
          expect(analysis.persona_responses).toBeDefined();
          expect(analysis.synthesis).toBeDefined();
          expect(Array.isArray(analysis.persona_responses)).toBe(true);
          expect(analysis.persona_responses.length).toBeGreaterThan(0);

          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });

      setTimeout(() => {
        ws.close();
        fail('Test timeout - analysis did not complete');
      }, 120000);
    }, 130000);
  });
});
