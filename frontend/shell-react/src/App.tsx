import { useEffect, useState } from 'react';
import { useAppState } from './context/AppContext';
import { apiClient } from './services/api';
import { LaboratoryLayout, ErrorBoundary, LoadingState, HistoryModal } from './components';
import { useWebComponents } from './hooks/useWebComponents';
import { useAnalysis } from './hooks/useAnalysis';
import { AnalysisDetail } from './types';
// Removed static import: import sampleCodesData from '../../../sample-codes/metadata.json';
// Now using samples from AppContext (loaded from API)
import './App.css';

function App() {
  const [lightning, setLightning] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const {
    sessionId,
    currentAnalysis,
    personaResponses,
    synthesis,
    isAnalyzing,
    error,
    samples,
    setError,
    setPersonaResponses,
    setSynthesis,
  } = useAppState();

  // Load Web Components
  const { componentsState, hasErrors, errors } = useWebComponents();
  
  // Analysis hook for API integration
  const { startAnalysis, startSampleAnalysis } = useAnalysis();

  // Handle code upload event from Svelte uploader
  useEffect(() => {
    const handleCodeUpload = async (e: Event) => {
      const customEvent = e as CustomEvent;
      const { code, filename, language, file } = customEvent.detail;

      console.log('Code uploaded:', { filename, language, hasFile: !!file });

      try {
        setError(null);

        // If file is provided, upload it first
        if (file) {
          console.log('Uploading file to S3...');
          const uploadResult = await apiClient.uploadFile(file, sessionId);
          console.log('File uploaded:', uploadResult);
        }

        // Start analysis with real API call
        console.log('Starting analysis via API...');
        await startAnalysis(code, filename, language);
        
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Analysis failed';
        console.error('Analysis error:', errorMessage);
        setError(errorMessage);
      }
    };

    const handleSampleSelected = async (e: Event) => {
      const customEvent = e as CustomEvent;
      const { code, filename, language } = customEvent.detail;
      
      console.log('Sample selected:', { filename, language, codeLength: code?.length });
      
      try {
        setError(null);
        
        // Start analysis with the code directly (no sampleId needed)
        console.log('Starting sample analysis via API...');
        await startAnalysis(code, filename, language);
        
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Analysis failed';
        console.error('Sample analysis error:', errorMessage);
        setError(errorMessage);
      }
    };

    window.addEventListener('code-uploaded', handleCodeUpload);
    window.addEventListener('sample-selected', handleSampleSelected);
    
    return () => {
      window.removeEventListener('code-uploaded', handleCodeUpload);
      window.removeEventListener('sample-selected', handleSampleSelected);
    };
  }, [sessionId, setError, startAnalysis, startSampleAnalysis]);

  // Random lightning effect
  useEffect(() => {
    const triggerLightning = () => {
      setLightning(true);
      setTimeout(() => setLightning(false), 200);
    };

    // Random lightning every 15-30 seconds
    const interval = setInterval(() => {
      if (Math.random() > 0.5) {
        triggerLightning();
        // Sometimes double flash
        if (Math.random() > 0.7) {
          setTimeout(triggerLightning, 300);
        }
      }
    }, 15000 + Math.random() * 15000);

    return () => clearInterval(interval);
  }, []);

  // WebSocket message handling is done in useWebSocketConnection hook
  // Removed duplicate handler to prevent personas from rendering multiple times

  // Listen for history link clicks from Vue header
  useEffect(() => {
    const handleHistoryClick = (e: Event) => {
      e.preventDefault();
      setIsHistoryOpen(true);
    };

    window.addEventListener('open-history', handleHistoryClick);
    
    return () => {
      window.removeEventListener('open-history', handleHistoryClick);
    };
  }, []);

  // Handle loading a past analysis from history
  const handleLoadAnalysis = (analysis: AnalysisDetail) => {
    console.log('Loading analysis from history:', analysis);
    
    // Convert history format to app format
    if (analysis.persona_responses) {
      setPersonaResponses(analysis.persona_responses);
    }
    
    if (analysis.synthesis) {
      setSynthesis(analysis.synthesis);
    }
    
    // Scroll to results
    setTimeout(() => {
      const personasSection = document.querySelector('.personas-section');
      if (personasSection) {
        personasSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  return (
    <ErrorBoundary>
      {/* Vue Header Component - Outside layout */}
      {componentsState['vue-header'].loaded && (
        <vue-header theme="spooky" />
      )}

      {/* History Modal */}
      <HistoryModal 
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onLoadAnalysis={handleLoadAnalysis}
      />
      
      <LaboratoryLayout lightning={lightning}>

        {/* Component Loading Errors */}
        {hasErrors && (
          <div className="error-banner">
            <span className="error-icon">⚠️</span>
            <span className="error-message">
              Failed to load some components: {errors.map(e => e.component).join(', ')}
            </span>
          </div>
        )}

        {/* Application Errors */}
        {error && (
          <div className="error-banner">
            <span className="error-icon">⚠️</span>
            <span className="error-message">{error}</span>
            <button 
              className="error-close"
              onClick={() => setError(null)}
              aria-label="Close error message"
            >
              ×
            </button>
          </div>
        )}

        {/* Svelte Uploader Component */}
        <section className="uploader-section">
          <h2 className="section-title">Submit Your Code</h2>
          {componentsState['svelte-uploader'].loaded ? (
            <svelte-uploader 
              samples={JSON.stringify(samples)}
            />
          ) : (
            <div className="placeholder-uploader">
              <p>📁 Loading file uploader component...</p>
            </div>
          )}
        </section>

        {/* Loading State */}
        {isAnalyzing && (
          <section className="progress-section">
            <LoadingState 
              message={
                currentAnalysis?.status === 'queued' 
                  ? "Analysis queued - preparing to summon the spirits..." 
                  : "Channeling the spirits of legendary programmers..."
              }
              steps={['Analyzing code', 'Summoning personas', 'Synthesizing wisdom']}
              currentStep={personaResponses.length > 0 ? 1 : 0}
            />
          </section>
        )}

        {/* Angular Persona Cards Component */}
        {personaResponses.length > 0 && (
          <section className="personas-section">
            <h2 className="section-title">The Spirits Speak</h2>
            {componentsState['angular-personas'].loaded ? (
              <angular-personas 
                personas={JSON.stringify(personaResponses)}
                loading={isAnalyzing.toString()}
              />
            ) : (
              <div className="placeholder-personas">
                <p>👻 Loading persona cards...</p>
                <p className="placeholder-note">
                  {personaResponses.length} persona response(s) received
                </p>
              </div>
            )}
          </section>
        )}

        {/* Solid.js Results Panel Component */}
        {synthesis && (
          <section className="synthesis-section">
            <h2 className="section-title">The Final Verdict</h2>
            {componentsState['solid-results'].loaded ? (
              <solid-results 
                synthesis={JSON.stringify(synthesis)}
              />
            ) : (
              <div className="placeholder-synthesis">
                <p>📜 Loading synthesis panel...</p>
                <p className="placeholder-note">
                  Synthesis complete with {synthesis.recommendations?.length || 0} recommendations
                </p>
              </div>
            )}
          </section>
        )}
      </LaboratoryLayout>
    </ErrorBoundary>
  );
}

export default App;
