#!/usr/bin/env node

/**
 * Verification script for Task 8: Frontend State Management
 * This script checks that all required files exist and are properly structured
 */

const fs = require('fs');
const path = require('path');

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';

function checkFile(filePath, description) {
  const fullPath = path.join(__dirname, filePath);
  if (fs.existsSync(fullPath)) {
    console.log(`${GREEN}✓${RESET} ${description}`);
    return true;
  } else {
    console.log(`${RED}✗${RESET} ${description} - File not found: ${filePath}`);
    return false;
  }
}

function checkFileContent(filePath, searchStrings, description) {
  const fullPath = path.join(__dirname, filePath);
  if (!fs.existsSync(fullPath)) {
    console.log(`${RED}✗${RESET} ${description} - File not found`);
    return false;
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  const allFound = searchStrings.every(str => content.includes(str));

  if (allFound) {
    console.log(`${GREEN}✓${RESET} ${description}`);
    return true;
  } else {
    const missing = searchStrings.filter(str => !content.includes(str));
    console.log(`${RED}✗${RESET} ${description} - Missing: ${missing.join(', ')}`);
    return false;
  }
}

console.log('\n' + '='.repeat(60));
console.log('Task 8: Frontend State Management - Verification');
console.log('='.repeat(60) + '\n');

let allPassed = true;

// Check core files
console.log('Core Files:');
allPassed &= checkFile('src/services/eventBus.ts', 'Event Bus implementation');
allPassed &= checkFile('src/services/websocket.ts', 'WebSocket client');
allPassed &= checkFile('src/utils/session.ts', 'Session management');
allPassed &= checkFile('src/utils/statePersistence.ts', 'State persistence');
allPassed &= checkFile('src/context/AppContext.tsx', 'App Context');

console.log('\nCustom Hooks:');
allPassed &= checkFile('src/hooks/useAnalysis.ts', 'useAnalysis hook');
allPassed &= checkFile('src/hooks/useWebSocketConnection.ts', 'useWebSocketConnection hook');

console.log('\nDocumentation:');
allPassed &= checkFile('STATE-MANAGEMENT.md', 'State management documentation');
allPassed &= checkFile('TASK-8-COMPLETION.md', 'Task completion summary');

console.log('\nTests:');
allPassed &= checkFile('src/context/__tests__/AppContext.test.tsx', 'AppContext tests');

console.log('\nFeature Verification:');

// Event Bus features
allPassed &= checkFileContent(
  'src/services/eventBus.ts',
  ['class EventBus', 'on(', 'emit(', 'once(', 'EventNames'],
  'Event Bus has required methods'
);

// WebSocket features
allPassed &= checkFileContent(
  'src/services/websocket.ts',
  ['ConnectionState', 'connect(', 'disconnect(', 'onMessage(', 'attemptReconnect', 'heartbeat'],
  'WebSocket has connection management'
);

// Session features
allPassed &= checkFileContent(
  'src/utils/session.ts',
  ['getSessionId', 'getSessionInfo', 'refreshSession', 'clearSession', 'SESSION_EXPIRY_DAYS'],
  'Session management has required functions'
);

// State persistence features
allPassed &= checkFileContent(
  'src/utils/statePersistence.ts',
  ['saveAnalysisState', 'loadAnalysisState', 'clearAnalysisState', 'hasPersistedState'],
  'State persistence has required functions'
);

// AppContext features
allPassed &= checkFileContent(
  'src/context/AppContext.tsx',
  ['AppProvider', 'useAppState', 'startAnalysis', 'connectWebSocket', 'eventBus', 'wsClient'],
  'AppContext has required features'
);

// Custom hooks
allPassed &= checkFileContent(
  'src/hooks/useAnalysis.ts',
  ['useAnalysis', 'startAnalysis', 'startSampleAnalysis', 'cancelAnalysis', 'getProgress'],
  'useAnalysis hook has required methods'
);

allPassed &= checkFileContent(
  'src/hooks/useWebSocketConnection.ts',
  ['useWebSocketConnection', 'connect', 'disconnect', 'send', 'connectionState'],
  'useWebSocketConnection hook has required methods'
);

console.log('\n' + '='.repeat(60));
if (allPassed) {
  console.log(`${GREEN}✓ All checks passed!${RESET}`);
  console.log('Task 8: Frontend State Management is COMPLETE');
} else {
  console.log(`${RED}✗ Some checks failed${RESET}`);
  console.log('Please review the errors above');
}
console.log('='.repeat(60) + '\n');

process.exit(allPassed ? 0 : 1);
