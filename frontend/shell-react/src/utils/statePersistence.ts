/**
 * State persistence utilities for saving and restoring application state
 */

import { Analysis, PersonaResponse, SynthesisResult } from '../types';

const STORAGE_PREFIX = 'frankenstein_';
const CURRENT_ANALYSIS_KEY = `${STORAGE_PREFIX}current_analysis`;
const PERSONA_RESPONSES_KEY = `${STORAGE_PREFIX}persona_responses`;
const SYNTHESIS_KEY = `${STORAGE_PREFIX}synthesis`;
const ANALYSIS_STATE_KEY = `${STORAGE_PREFIX}analysis_state`;

export interface PersistedAnalysisState {
  currentAnalysis: Analysis | null;
  personaResponses: PersonaResponse[];
  synthesis: SynthesisResult | null;
  isAnalyzing: boolean;
  timestamp: string;
}

/**
 * Save current analysis state to localStorage
 */
export function saveAnalysisState(state: PersistedAnalysisState): void {
  try {
    const stateWithTimestamp = {
      ...state,
      timestamp: new Date().toISOString()
    };
    localStorage.setItem(ANALYSIS_STATE_KEY, JSON.stringify(stateWithTimestamp));
  } catch (error) {
    console.error('Failed to save analysis state:', error);
  }
}

/**
 * Load analysis state from localStorage
 * Returns null if no state exists or if state is too old (> 1 hour)
 */
export function loadAnalysisState(): PersistedAnalysisState | null {
  try {
    const stored = localStorage.getItem(ANALYSIS_STATE_KEY);
    if (!stored) return null;

    const state: PersistedAnalysisState = JSON.parse(stored);
    
    // Check if state is too old (more than 1 hour)
    const timestamp = new Date(state.timestamp);
    const now = new Date();
    const hoursSinceUpdate = (now.getTime() - timestamp.getTime()) / (1000 * 60 * 60);
    
    if (hoursSinceUpdate > 1) {
      console.log('Persisted state is too old, discarding');
      clearAnalysisState();
      return null;
    }
    
    return state;
  } catch (error) {
    console.error('Failed to load analysis state:', error);
    return null;
  }
}

/**
 * Clear persisted analysis state
 */
export function clearAnalysisState(): void {
  try {
    localStorage.removeItem(ANALYSIS_STATE_KEY);
    localStorage.removeItem(CURRENT_ANALYSIS_KEY);
    localStorage.removeItem(PERSONA_RESPONSES_KEY);
    localStorage.removeItem(SYNTHESIS_KEY);
  } catch (error) {
    console.error('Failed to clear analysis state:', error);
  }
}

/**
 * Save individual pieces of state (for backward compatibility)
 */
export function saveCurrentAnalysis(analysis: Analysis | null): void {
  try {
    if (analysis) {
      localStorage.setItem(CURRENT_ANALYSIS_KEY, JSON.stringify(analysis));
    } else {
      localStorage.removeItem(CURRENT_ANALYSIS_KEY);
    }
  } catch (error) {
    console.error('Failed to save current analysis:', error);
  }
}

export function savePersonaResponses(responses: PersonaResponse[]): void {
  try {
    localStorage.setItem(PERSONA_RESPONSES_KEY, JSON.stringify(responses));
  } catch (error) {
    console.error('Failed to save persona responses:', error);
  }
}

export function saveSynthesis(synthesis: SynthesisResult | null): void {
  try {
    if (synthesis) {
      localStorage.setItem(SYNTHESIS_KEY, JSON.stringify(synthesis));
    } else {
      localStorage.removeItem(SYNTHESIS_KEY);
    }
  } catch (error) {
    console.error('Failed to save synthesis:', error);
  }
}

/**
 * Check if there's any persisted state
 */
export function hasPersistedState(): boolean {
  return localStorage.getItem(ANALYSIS_STATE_KEY) !== null;
}

/**
 * Get storage usage information
 */
export function getStorageInfo(): {
  used: number;
  available: number;
  percentage: number;
} {
  try {
    let used = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) {
        const value = localStorage.getItem(key);
        used += (key.length + (value?.length || 0)) * 2; // UTF-16 encoding
      }
    }
    
    // Most browsers allow 5-10MB, we'll assume 5MB
    const available = 5 * 1024 * 1024;
    const percentage = (used / available) * 100;
    
    return { used, available, percentage };
  } catch (error) {
    console.error('Failed to get storage info:', error);
    return { used: 0, available: 0, percentage: 0 };
  }
}
