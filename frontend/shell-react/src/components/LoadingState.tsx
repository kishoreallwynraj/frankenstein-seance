import './LoadingState.css';

interface LoadingStateProps {
  message?: string;
  steps?: string[];
  currentStep?: number;
}

export function LoadingState({ 
  message = 'Channeling the spirits of legendary programmers...', 
  steps = [
    'Analyzing code',
    'Summoning personas',
    'Synthesizing wisdom'
  ],
  currentStep = 0
}: LoadingStateProps) {
  return (
    <div className="loading-state">
      <div className="loading-content">
        <div className="loading-spinner-container">
          <div className="loading-spinner"></div>
          <div className="loading-glow"></div>
        </div>
        
        <p className="loading-message">{message}</p>
        
        {steps.length > 0 && (
          <div className="loading-steps">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`loading-step ${index <= currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
              >
                <div className="step-indicator">
                  {index < currentStep ? '✓' : index + 1}
                </div>
                <span className="step-text">{step}</span>
              </div>
            ))}
          </div>
        )}
        
        <div className="loading-spirits">
          <div className="spirit spirit-1">👻</div>
          <div className="spirit spirit-2">👻</div>
          <div className="spirit spirit-3">👻</div>
        </div>
      </div>
    </div>
  );
}
