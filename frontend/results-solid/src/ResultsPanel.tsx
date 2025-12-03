import { customElement } from 'solid-element';
import { createSignal, createEffect, For, Show } from 'solid-js';
import type { Synthesis, Recommendation } from './types';

customElement('solid-results', {
  synthesis: undefined,
  recommendations: undefined,
  loading: false
}, (props: any) => {
  const [synthesis, setSynthesis] = createSignal<Synthesis | null>(null);
  const [recommendations, setRecommendations] = createSignal<Recommendation[]>([]);
  const [loading, setLoading] = createSignal(false);

  // Watch for prop changes
  createEffect(() => {
    console.log('Props changed:', { synthesis: props.synthesis, recommendations: props.recommendations, loading: props.loading });
    
    if (props.synthesis) {
      try {
        const parsed = typeof props.synthesis === 'string' 
          ? JSON.parse(props.synthesis) 
          : props.synthesis;
        console.log('Parsed synthesis:', parsed);
        setSynthesis(parsed);
      } catch (e) {
        console.error('Failed to parse synthesis:', e);
        setSynthesis(null);
      }
    } else {
      setSynthesis(null);
    }
  });

  createEffect(() => {
    // Get recommendations from synthesis if not provided separately
    const recsFromProps = props.recommendations;
    const recsFromSynthesis = synthesis()?.recommendations;
    
    let recsToUse = recsFromProps || recsFromSynthesis;
    
    if (recsToUse) {
      try {
        const parsed = typeof recsToUse === 'string'
          ? JSON.parse(recsToUse)
          : recsToUse;
        console.log('Parsed recommendations:', parsed);
        
        // Convert string array to Recommendation objects if needed
        if (Array.isArray(parsed)) {
          const converted = parsed.map((rec: any, index: number) => {
            // If it's already an object with the right structure, use it
            if (typeof rec === 'object' && rec.title) {
              return rec;
            }
            // Otherwise, convert string to object
            return {
              priority: index + 1,
              title: `Recommendation ${index + 1}`,
              description: typeof rec === 'string' ? rec : JSON.stringify(rec),
              impact: 'medium' as const
            };
          });
          setRecommendations(converted);
        } else {
          setRecommendations([]);
        }
      } catch (e) {
        console.error('Failed to parse recommendations:', e);
        setRecommendations([]);
      }
    } else {
      setRecommendations([]);
    }
  });

  createEffect(() => {
    const loadingValue = props.loading;
    const isLoading = loadingValue === 'true' || loadingValue === true;
    console.log('Loading state:', isLoading);
    setLoading(isLoading);
  });

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'critical': return '#dc2626';
      case 'high': return '#ea580c';
      case 'medium': return '#d97706';
      case 'low': return '#65a30d';
      default: return '#6b7280';
    }
  };

  const getImpactLabel = (impact: string) => {
    if (!impact) return 'Unknown';
    return impact.charAt(0).toUpperCase() + impact.slice(1);
  };

  return (
    <div class="results-container">
      <style>{`
        .results-container {
          position: relative;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          border: 2px solid rgba(118, 169, 250, 0.3);
          border-radius: 12px;
          padding: 2rem;
          color: #e0e0e0;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
          min-height: 300px;
        }

        .microfrontend-badge {
          position: absolute;
          top: 12px;
          right: 12px;
          background: rgba(118, 169, 250, 0.15);
          border: 1px solid rgba(118, 169, 250, 0.4);
          color: #76a9fa;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 6px;
          z-index: 100;
          backdrop-filter: blur(10px);
          cursor: help;
          transition: all 0.3s ease;
        }

        .microfrontend-badge:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 12px rgba(118, 169, 250, 0.3);
        }

        .framework-icon {
          font-size: 14px;
        }

        .framework-name {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }

        .results-header {
          margin-bottom: 2rem;
        }

        .results-title {
          font-size: 2rem;
          font-weight: 700;
          color: #76a9fa;
          margin: 0 0 1rem 0;
          text-shadow: 0 0 20px rgba(118, 169, 250, 0.5);
        }

        .loading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 200px;
          gap: 1rem;
        }

        .loading-spinner {
          width: 50px;
          height: 50px;
          border: 4px solid rgba(118, 169, 250, 0.2);
          border-top-color: #76a9fa;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .loading-text {
          color: #76a9fa;
          font-size: 1.1rem;
        }

        .empty-state {
          text-align: center;
          padding: 3rem 1rem;
          color: #9ca3af;
        }

        .empty-state-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
          opacity: 0.5;
        }

        .synthesis-section {
          margin-bottom: 2rem;
          animation: fadeInGlow 0.6s ease-in;
        }

        @keyframes fadeInGlow {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .section-title {
          font-size: 1.5rem;
          font-weight: 600;
          color: #76a9fa;
          margin: 0 0 1rem 0;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .section-icon {
          font-size: 1.3rem;
        }

        .summary-text {
          font-size: 1.1rem;
          line-height: 1.8;
          color: #d1d5db;
          margin-bottom: 1.5rem;
          padding: 1rem;
          background: rgba(0, 0, 0, 0.2);
          border-left: 4px solid #76a9fa;
          border-radius: 4px;
        }

        .themes-list, .insights-list {
          list-style: none;
          padding: 0;
          margin: 1rem 0;
        }

        .themes-list li, .insights-list li {
          padding: 0.75rem 1rem;
          margin-bottom: 0.5rem;
          background: rgba(118, 169, 250, 0.1);
          border-left: 3px solid #76a9fa;
          border-radius: 4px;
          transition: all 0.3s ease;
        }

        .themes-list li:hover, .insights-list li:hover {
          background: rgba(118, 169, 250, 0.2);
          transform: translateX(5px);
        }

        .code-example {
          margin: 1.5rem 0;
          background: #0d1117;
          border: 1px solid rgba(118, 169, 250, 0.3);
          border-radius: 8px;
          overflow: hidden;
        }

        .code-header {
          background: rgba(118, 169, 250, 0.1);
          padding: 0.75rem 1rem;
          font-size: 0.9rem;
          color: #76a9fa;
          font-weight: 600;
          border-bottom: 1px solid rgba(118, 169, 250, 0.3);
        }

        .code-content {
          padding: 1rem;
          overflow-x: auto;
        }

        .code-content pre {
          margin: 0;
          font-family: 'Courier New', Courier, monospace;
          font-size: 0.9rem;
          line-height: 1.6;
          color: #e0e0e0;
        }

        .final-verdict {
          padding: 1.5rem;
          background: linear-gradient(135deg, rgba(118, 169, 250, 0.1) 0%, rgba(118, 169, 250, 0.05) 100%);
          border: 2px solid rgba(118, 169, 250, 0.3);
          border-radius: 8px;
          margin-top: 2rem;
        }

        .final-verdict-text {
          font-size: 1.05rem;
          line-height: 1.8;
          color: #d1d5db;
        }

        .recommendations-section {
          margin-top: 2rem;
          animation: fadeInGlow 0.8s ease-in;
        }

        .recommendations-list {
          list-style: none;
          padding: 0;
          margin: 1rem 0;
        }

        .recommendation-item {
          padding: 1.25rem;
          margin-bottom: 1rem;
          background: rgba(0, 0, 0, 0.3);
          border-left: 4px solid;
          border-radius: 8px;
          transition: all 0.3s ease;
        }

        .recommendation-item:hover {
          transform: translateX(5px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .recommendation-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.75rem;
        }

        .recommendation-title {
          font-size: 1.1rem;
          font-weight: 600;
          color: #e0e0e0;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .priority-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          background: rgba(118, 169, 250, 0.2);
          border: 1px solid #76a9fa;
          border-radius: 50%;
          font-size: 0.85rem;
          font-weight: 700;
          color: #76a9fa;
        }

        .impact-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.85rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .recommendation-description {
          color: #d1d5db;
          line-height: 1.6;
        }
      `}</style>

      <div class="microfrontend-badge solid" title="This component is built with Solid.js">
        <span class="framework-icon">💠</span>
        <span class="framework-name">Solid.js</span>
      </div>

      <div class="results-header">
        <h2 class="results-title">⚡ The Final Verdict</h2>
      </div>

      <Show when={loading()}>
        <div class="loading-state">
          <div class="loading-spinner"></div>
          <p class="loading-text">Synthesizing insights from the spirits...</p>
        </div>
      </Show>

      <Show when={!loading() && !synthesis()}>
        <div class="empty-state">
          <div class="empty-state-icon">🔮</div>
          <p>Awaiting the wisdom of the legendary programmers...</p>
        </div>
      </Show>

      <Show when={!loading() && synthesis()}>
        <div class="synthesis-section">
          <h3 class="section-title">
            <span class="section-icon">📝</span>
            Summary
          </h3>
          <div class="summary-text">{synthesis()?.summary}</div>

          <Show when={synthesis()?.commonThemes && synthesis()!.commonThemes.length > 0}>
            <h3 class="section-title">
              <span class="section-icon">🎯</span>
              Common Themes
            </h3>
            <ul class="themes-list">
              <For each={synthesis()?.commonThemes}>
                {(theme) => <li>{theme}</li>}
              </For>
            </ul>
          </Show>

          <Show when={synthesis()?.uniqueInsights && synthesis()!.uniqueInsights.length > 0}>
            <h3 class="section-title">
              <span class="section-icon">💡</span>
              Unique Insights
            </h3>
            <ul class="insights-list">
              <For each={synthesis()?.uniqueInsights}>
                {(insight) => <li>{insight}</li>}
              </For>
            </ul>
          </Show>

          <Show when={synthesis()?.codeExample}>
            <div class="code-example">
              <div class="code-header">💻 Recommended Code Example</div>
              <div class="code-content">
                <pre>{synthesis()?.codeExample}</pre>
              </div>
            </div>
          </Show>

          <Show when={synthesis()?.finalVerdict}>
            <div class="final-verdict">
              <h3 class="section-title">
                <span class="section-icon">⚖️</span>
                Final Verdict
              </h3>
              <p class="final-verdict-text">{synthesis()?.finalVerdict}</p>
            </div>
          </Show>
        </div>

        <Show when={recommendations().length > 0}>
          <div class="recommendations-section">
            <h3 class="section-title">
              <span class="section-icon">🎯</span>
              Prioritized Recommendations
            </h3>
            <ul class="recommendations-list">
              <For each={recommendations()}>
                {(rec) => (
                  <li 
                    class="recommendation-item"
                    style={{ 'border-left-color': getImpactColor(rec.impact) }}
                  >
                    <div class="recommendation-header">
                      <div class="recommendation-title">
                        <span class="priority-badge">{rec.priority}</span>
                        {rec.title}
                      </div>
                      <span 
                        class="impact-badge"
                        style={{ 
                          'background-color': getImpactColor(rec.impact) + '20',
                          'color': getImpactColor(rec.impact),
                          'border': `1px solid ${getImpactColor(rec.impact)}`
                        }}
                      >
                        {getImpactLabel(rec.impact)}
                      </span>
                    </div>
                    <p class="recommendation-description">{rec.description}</p>
                  </li>
                )}
              </For>
            </ul>
          </div>
        </Show>
      </Show>
    </div>
  );
});
