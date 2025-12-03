import { ReactNode, useState } from 'react';
import './LaboratoryLayout.css';

interface LaboratoryLayoutProps {
  children: ReactNode;
  lightning?: boolean;
}

export function LaboratoryLayout({ children, lightning = false }: LaboratoryLayoutProps) {
  const [showArchitectureInfo, setShowArchitectureInfo] = useState(false);

  return (
    <div className={`laboratory-container ${lightning ? 'lightning-flash' : ''}`}>
      {/* Background Effects */}
      <div className="laboratory-background">
        <div className="fog-layer"></div>
        <div className="particles">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 10}s`,
                animationDuration: `${15 + Math.random() * 10}s`,
              }}
            ></div>
          ))}
        </div>
        <div className="candles">
          <div className="candle"></div>
          <div className="candle"></div>
          <div className="candle"></div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="laboratory-main">
        <div className="laboratory-grid">
          {children}
        </div>
      </main>

      {/* Footer with Architecture Info */}
      <footer className="laboratory-footer">
        <div className="architecture-info">
          <button
            className="info-toggle"
            onClick={() => setShowArchitectureInfo(!showArchitectureInfo)}
            aria-expanded={showArchitectureInfo}
            aria-label="Toggle architecture information"
          >
            🔧 {showArchitectureInfo ? 'Hide' : 'View'} Architecture
          </button>

          {showArchitectureInfo && (
            <div className="architecture-panel" role="region" aria-label="Architecture information">
              <div className="architecture-content">
                <h3 className="architecture-title">
                  <span className="architecture-icon">⚡</span>
                  Frankenstein Architecture
                </h3>
                <p className="architecture-description">
                  This application is stitched together from incompatible technologies,
                  just like Dr. Frankenstein's creation. A polyglot full-stack system
                  demonstrating micro-frontends, serverless backends, and AI orchestration.
                </p>

                <div className="architecture-section">
                  <h4 className="section-title">🎨 Frontend - Micro-Frontends</h4>
                  <div className="framework-list">
                    <div className="framework-item react">
                      <span className="framework-badge">⚛️</span>
                      <div className="framework-details">
                        <strong>React 18</strong>
                        <span className="framework-role">Shell & Orchestration</span>
                      </div>
                    </div>

                    <div className="framework-item vue">
                      <span className="framework-badge">⚡</span>
                      <div className="framework-details">
                        <strong>Vue 3</strong>
                        <span className="framework-role">Header & Navigation</span>
                      </div>
                    </div>

                    <div className="framework-item svelte">
                      <span className="framework-badge">🔥</span>
                      <div className="framework-details">
                        <strong>Svelte 4</strong>
                        <span className="framework-role">Code Uploader</span>
                      </div>
                    </div>

                    <div className="framework-item angular">
                      <span className="framework-badge">🅰️</span>
                      <div className="framework-details">
                        <strong>Angular 17</strong>
                        <span className="framework-role">Persona Cards</span>
                      </div>
                    </div>

                    <div className="framework-item solid">
                      <span className="framework-badge">💠</span>
                      <div className="framework-details">
                        <strong>Solid.js</strong>
                        <span className="framework-role">Results Panel</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="architecture-section">
                  <h4 className="section-title">⚙️ Backend - Serverless & Polyglot Services</h4>
                  <div className="framework-list">
                    <div className="framework-item lambda">
                      <span className="framework-badge">λ</span>
                      <div className="framework-details">
                        <strong>AWS Lambda</strong>
                        <span className="framework-role">API Handlers (Node.js)</span>
                      </div>
                    </div>

                    <div className="framework-item bedrock">
                      <span className="framework-badge">🤖</span>
                      <div className="framework-details">
                        <strong>AWS Bedrock</strong>
                        <span className="framework-role">Claude AI Personas</span>
                      </div>
                    </div>

                    <div className="framework-item python">
                      <span className="framework-badge">🐍</span>
                      <div className="framework-details">
                        <strong>Python + FastAPI</strong>
                        <span className="framework-role">Analysis Service (ECS)</span>
                      </div>
                    </div>

                    <div className="framework-item nodejs">
                      <span className="framework-badge">🟢</span>
                      <div className="framework-details">
                        <strong>Node.js + Express</strong>
                        <span className="framework-role">Analysis Service (ECS)</span>
                      </div>
                    </div>

                    <div className="framework-item rust">
                      <span className="framework-badge">🦀</span>
                      <div className="framework-details">
                        <strong>Rust + Axum</strong>
                        <span className="framework-role">Analysis Service (ECS)</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="architecture-section">
                  <h4 className="section-title">☁️ AWS Infrastructure</h4>
                  <div className="framework-list">
                    <div className="framework-item aws">
                      <span className="framework-badge">📡</span>
                      <div className="framework-details">
                        <strong>API Gateway</strong>
                        <span className="framework-role">REST + WebSocket APIs</span>
                      </div>
                    </div>

                    <div className="framework-item aws">
                      <span className="framework-badge">🗄️</span>
                      <div className="framework-details">
                        <strong>RDS PostgreSQL</strong>
                        <span className="framework-role">Analysis History</span>
                      </div>
                    </div>

                    <div className="framework-item aws">
                      <span className="framework-badge">🐳</span>
                      <div className="framework-details">
                        <strong>ECS Fargate</strong>
                        <span className="framework-role">Polyglot Services</span>
                      </div>
                    </div>

                    <div className="framework-item aws">
                      <span className="framework-badge">🔐</span>
                      <div className="framework-details">
                        <strong>Secrets Manager + KMS</strong>
                        <span className="framework-role">Security & Encryption</span>
                      </div>
                    </div>

                    <div className="framework-item aws">
                      <span className="framework-badge">📊</span>
                      <div className="framework-details">
                        <strong>CloudWatch</strong>
                        <span className="framework-role">Monitoring & Logs</span>
                      </div>
                    </div>

                    <div className="framework-item aws">
                      <span className="framework-badge">🌐</span>
                      <div className="framework-details">
                        <strong>CloudFront + S3</strong>
                        <span className="framework-role">CDN & Static Hosting</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="stitching-info">
                  <p>
                    <strong>🧵 Integration:</strong> Web Components (frontend), 
                    REST/WebSocket APIs (communication), SNS/SQS (async processing), 
                    and AWS CDK (infrastructure as code).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="footer-credits">
          <p>Built for Kiroween Hackathon 2025</p>
        </div>
      </footer>

      {/* Stitching Visual Effects */}
      <div className="stitching-effects" aria-hidden="true">
        <div className="stitch stitch-1"></div>
        <div className="stitch stitch-2"></div>
        <div className="stitch stitch-3"></div>
        <div className="stitch stitch-4"></div>
      </div>

      {/* React Shell Badge */}
      <div className="shell-badge" title="React 18 - Application Shell & Orchestrator">
        <span className="shell-icon">⚛️</span>
        <span className="shell-label">Shell</span>
      </div>
    </div>
  );
}
