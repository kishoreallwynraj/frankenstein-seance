/**
 * Test Setup and Configuration
 * Provides utilities and configuration for integration tests
 */

export interface TestConfig {
  apiGatewayUrl: string;
  websocketUrl: string;
  databaseConfig: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
  };
  polyglotServices: {
    python: string;
    nodejs: string;
    rust: string;
  };
  bedrockConfig: {
    region: string;
    modelId: string;
  };
}

/**
 * Load test configuration from environment variables
 */
export function loadTestConfig(): TestConfig {
  return {
    apiGatewayUrl: process.env.API_GATEWAY_URL || 'http://localhost:3000',
    websocketUrl: process.env.WEBSOCKET_URL || 'ws://localhost:3001',
    databaseConfig: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'frankenstein_seance_test',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres'
    },
    polyglotServices: {
      python: process.env.PYTHON_SERVICE_URL || 'http://localhost:8001',
      nodejs: process.env.NODEJS_SERVICE_URL || 'http://localhost:8002',
      rust: process.env.RUST_SERVICE_URL || 'http://localhost:8003'
    },
    bedrockConfig: {
      region: process.env.AWS_REGION || 'us-east-1',
      modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0'
    }
  };
}

/**
 * Sample code for testing
 */
export const SAMPLE_CODES = {
  validPython: `
def calculate_sum(numbers):
    total = 0
    for num in numbers:
        total += num
    return total

result = calculate_sum([1, 2, 3, 4, 5])
print(result)
`,
  invalidPython: `
def broken_function(
    # Missing closing parenthesis
    print("This won't work")
`,
  validJavaScript: `
function greet(name) {
  console.log('Hello, ' + name);
}

greet('World');
`,
  memoryLeak: `
# Python memory leak example
file_handles = []

def leak_memory():
    for i in range(1000):
        f = open('test.txt', 'r')
        file_handles.append(f)
        # Files never closed!

leak_memory()
`,
  sqlInjection: `
// SQL Injection vulnerability
const userId = req.query.id;
const query = "SELECT * FROM users WHERE id = " + userId;
db.query(query);
`
};

/**
 * Wait for a condition to be true
 */
export async function waitFor(
  condition: () => boolean | Promise<boolean>,
  timeout: number = 5000,
  interval: number = 100
): Promise<void> {
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  
  throw new Error(`Timeout waiting for condition after ${timeout}ms`);
}

/**
 * Generate a unique session ID for testing
 */
export function generateSessionId(): string {
  return `test-session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Clean up test data from database
 */
export async function cleanupTestData(sessionId: string, dbClient: any): Promise<void> {
  try {
    await dbClient.query('DELETE FROM analyses WHERE session_id IN (SELECT session_id FROM sessions WHERE session_id = $1)', [sessionId]);
    await dbClient.query('DELETE FROM sessions WHERE session_id = $1', [sessionId]);
  } catch (error) {
    console.error('Error cleaning up test data:', error);
  }
}

/**
 * Wait for analysis to reach a specific status
 */
export async function waitForAnalysisStatus(
  sessionId: string,
  status: string,
  dbClient: any,
  timeout: number = 30000
): Promise<any> {
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    const result = await dbClient.query(
      'SELECT * FROM analyses WHERE session_id = $1',
      [sessionId]
    );
    
    if (result.rows.length > 0 && result.rows[0].status === status) {
      return result.rows[0];
    }
    
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  throw new Error(`Timeout waiting for analysis status '${status}' after ${timeout}ms`);
}

/**
 * Wait for WebSocket message of specific type
 */
export async function waitForWebSocketMessage(
  ws: any,
  messageType: string,
  timeout: number = 30000
): Promise<any> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for WebSocket message type '${messageType}'`));
    }, timeout);

    const messageHandler = (data: any) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type === messageType) {
          clearTimeout(timer);
          ws.removeListener('message', messageHandler);
          resolve(message);
        }
      } catch (error) {
        // Ignore parse errors
      }
    };

    ws.on('message', messageHandler);
  });
}
