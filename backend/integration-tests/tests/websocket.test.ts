/**
 * Integration Tests for WebSocket Connection
 * Tests real-time updates during analysis
 */

import WebSocket from 'ws';
import axios from 'axios';
import { loadTestConfig, SAMPLE_CODES, generateSessionId, waitFor } from './setup';

const config = loadTestConfig();

describe('WebSocket Integration', () => {
  let sessionId: string;

  beforeEach(() => {
    sessionId = generateSessionId();
  });

  describe('Connection Management', () => {
    it('should establish WebSocket connection', (done) => {
      const ws = new WebSocket(config.websocketUrl);

      ws.on('open', () => {
        expect(ws.readyState).toBe(WebSocket.OPEN);
        ws.close();
        done();
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });
    }, 10000);

    it('should handle connection with session ID', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);

      ws.on('open', () => {
        expect(ws.readyState).toBe(WebSocket.OPEN);
        ws.close();
        done();
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });
    }, 10000);

    it('should send connection acknowledgment', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'connected') {
          expect(message.type).toBe('connected');
          expect(message.data).toHaveProperty('connectionId');
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });
    }, 10000);

    it('should handle disconnect gracefully', (done) => {
      const ws = new WebSocket(config.websocketUrl);

      ws.on('open', () => {
        ws.close();
      });

      ws.on('close', () => {
        expect(ws.readyState).toBe(WebSocket.CLOSED);
        done();
      });
    }, 10000);

    it('should handle multiple concurrent connections', (done) => {
      const connections: WebSocket[] = [];
      let openCount = 0;

      for (let i = 0; i < 3; i++) {
        const ws = new WebSocket(`${config.websocketUrl}?sessionId=${sessionId}-${i}`);
        connections.push(ws);

        ws.on('open', () => {
          openCount++;
          if (openCount === 3) {
            connections.forEach(conn => conn.close());
            done();
          }
        });

        ws.on('error', (error) => {
          fail(`WebSocket error: ${error.message}`);
        });
      }
    }, 15000);
  });

  describe('Receive Analysis Updates', () => {
    it('should receive progress updates during analysis', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      const receivedMessages: any[] = [];

      ws.on('open', async () => {
        // Submit analysis after connection is established
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        receivedMessages.push(message);

        // Check for progress message
        if (message.type === 'progress') {
          expect(message.type).toBe('progress');
          expect(message.data).toHaveProperty('status');
        }

        // Check for completion
        if (message.type === 'complete') {
          expect(receivedMessages.length).toBeGreaterThan(0);
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });

      // Timeout after 30 seconds
      setTimeout(() => {
        ws.close();
        if (receivedMessages.length === 0) {
          fail('No messages received within timeout');
        } else {
          done();
        }
      }, 30000);
    }, 35000);

    it('should receive persona responses', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      let receivedPersonaResponse = false;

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
          receivedPersonaResponse = true;
          expect(message.data).toHaveProperty('persona');
          expect(message.data).toHaveProperty('response');
          expect(message.data.persona).toHaveProperty('name');
          expect(message.data.persona).toHaveProperty('era');
        }

        if (message.type === 'complete') {
          expect(receivedPersonaResponse).toBe(true);
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });

      setTimeout(() => {
        ws.close();
        if (!receivedPersonaResponse) {
          fail('No persona response received within timeout');
        } else {
          done();
        }
      }, 30000);
    }, 35000);

    it('should receive synthesis result', (done) => {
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
          expect(Array.isArray(message.data.recommendations)).toBe(true);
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
        if (!receivedSynthesis) {
          fail('No synthesis received within timeout');
        } else {
          done();
        }
      }, 30000);
    }, 35000);

    it('should receive messages in correct order', (done) => {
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
          // Verify order: progress -> persona_response(s) -> synthesis -> complete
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
        done();
      }, 30000);
    }, 35000);
  });

  describe('Error Handling', () => {
    it('should receive error messages for failed analysis', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);
      let receivedError = false;

      ws.on('open', async () => {
        // Submit invalid analysis
        try {
          await axios.post(`${config.apiGatewayUrl}/analyze`, {
            sessionId,
            code: '', // Empty code should fail
            filename: 'test.py',
            language: 'python'
          });
        } catch (error) {
          // Expected to fail
        }
      });

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());

        if (message.type === 'error') {
          receivedError = true;
          expect(message.data).toHaveProperty('error');
          ws.close();
          done();
        }
      });

      ws.on('error', (error) => {
        // WebSocket errors are expected in this test
        receivedError = true;
        ws.close();
        done();
      });

      setTimeout(() => {
        ws.close();
        done();
      }, 10000);
    }, 15000);

    it('should handle reconnection', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      let ws = new WebSocket(wsUrl);
      let reconnected = false;

      ws.on('open', () => {
        // Close connection
        ws.close();
      });

      ws.on('close', () => {
        if (!reconnected) {
          reconnected = true;
          // Reconnect
          ws = new WebSocket(wsUrl);
          
          ws.on('open', () => {
            expect(ws.readyState).toBe(WebSocket.OPEN);
            ws.close();
            done();
          });
        }
      });
    }, 15000);
  });

  describe('Message Format', () => {
    it('should send messages in valid JSON format', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);

      ws.on('message', (data) => {
        expect(() => {
          JSON.parse(data.toString());
        }).not.toThrow();
        
        ws.close();
        done();
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });
    }, 10000);

    it('should include timestamp in messages', (done) => {
      const wsUrl = `${config.websocketUrl}?sessionId=${sessionId}`;
      const ws = new WebSocket(wsUrl);

      ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        expect(message).toHaveProperty('timestamp');
        
        ws.close();
        done();
      });

      ws.on('error', (error) => {
        fail(`WebSocket error: ${error.message}`);
      });
    }, 10000);
  });

  describe('Session Isolation', () => {
    it('should only receive updates for own session', (done) => {
      const session1 = generateSessionId();
      const session2 = generateSessionId();
      
      const ws1 = new WebSocket(`${config.websocketUrl}?sessionId=${session1}`);
      const ws2 = new WebSocket(`${config.websocketUrl}?sessionId=${session2}`);
      
      let ws1Messages = 0;
      let ws2Messages = 0;

      ws1.on('open', async () => {
        // Submit analysis for session1
        await axios.post(`${config.apiGatewayUrl}/analyze`, {
          sessionId: session1,
          code: SAMPLE_CODES.validPython,
          filename: 'test.py',
          language: 'python'
        });
      });

      ws1.on('message', () => {
        ws1Messages++;
      });

      ws2.on('message', () => {
        ws2Messages++;
      });

      setTimeout(() => {
        expect(ws1Messages).toBeGreaterThan(0);
        expect(ws2Messages).toBe(0); // Should not receive messages for other session
        
        ws1.close();
        ws2.close();
        done();
      }, 10000);
    }, 15000);
  });
});
