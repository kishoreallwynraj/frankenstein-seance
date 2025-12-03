// Session management using localStorage
const SESSION_KEY = 'frankenstein_session_id';
const SESSION_CREATED_KEY = 'frankenstein_session_created';
const SESSION_LAST_ACCESSED_KEY = 'frankenstein_session_last_accessed';
const SESSION_EXPIRY_DAYS = 30;

export interface SessionInfo {
  sessionId: string;
  createdAt: string;
  lastAccessed: string;
  isExpired: boolean;
}

export function getSessionId(): string {
  let sessionId = localStorage.getItem(SESSION_KEY);
  const createdAt = localStorage.getItem(SESSION_CREATED_KEY);
  
  // Check if session exists and is not expired
  if (sessionId && createdAt) {
    const created = new Date(createdAt);
    const now = new Date();
    const daysSinceCreation = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysSinceCreation > SESSION_EXPIRY_DAYS) {
      console.log('Session expired, creating new session');
      clearSession();
      sessionId = null;
    }
  }
  
  if (!sessionId) {
    sessionId = generateSessionId();
    const now = new Date().toISOString();
    localStorage.setItem(SESSION_KEY, sessionId);
    localStorage.setItem(SESSION_CREATED_KEY, now);
    localStorage.setItem(SESSION_LAST_ACCESSED_KEY, now);
  } else {
    // Update last accessed time
    localStorage.setItem(SESSION_LAST_ACCESSED_KEY, new Date().toISOString());
  }
  
  return sessionId;
}

export function getSessionInfo(): SessionInfo {
  const sessionId = getSessionId();
  const createdAt = localStorage.getItem(SESSION_CREATED_KEY) || new Date().toISOString();
  const lastAccessed = localStorage.getItem(SESSION_LAST_ACCESSED_KEY) || new Date().toISOString();
  
  const created = new Date(createdAt);
  const now = new Date();
  const daysSinceCreation = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
  const isExpired = daysSinceCreation > SESSION_EXPIRY_DAYS;
  
  return {
    sessionId,
    createdAt,
    lastAccessed,
    isExpired
  };
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_CREATED_KEY);
  localStorage.removeItem(SESSION_LAST_ACCESSED_KEY);
}

export function refreshSession(): void {
  localStorage.setItem(SESSION_LAST_ACCESSED_KEY, new Date().toISOString());
}

function generateSessionId(): string {
  // Generate a UUID-like session ID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}
