import { useState, useEffect } from 'react';
import { useAppState } from '../context/AppContext';
import { apiClient } from '../services/api';
import { HistoryItem, AnalysisDetail } from '../types';
import './HistoryModal.css';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadAnalysis: (analysis: AnalysisDetail) => void;
}

export function HistoryModal({ isOpen, onClose, onLoadAnalysis }: HistoryModalProps) {
  const { sessionId } = useAppState();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen, page]);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.getHistory(sessionId, page, 10);
      setHistory(response.analyses);
      setTotal(response.total);
      setHasMore(response.hasMore);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadAnalysis = async (item: HistoryItem) => {
    try {
      setLoading(true);
      const detail = await apiClient.getAnalysisDetail(item.id, sessionId);
      onLoadAnalysis(detail);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analysis');
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('Are you sure you want to clear all history? This cannot be undone.')) {
      return;
    }

    try {
      setLoading(true);
      await apiClient.clearHistory(sessionId);
      setHistory([]);
      setTotal(0);
      setHasMore(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'complete': return '✅';
      case 'processing': return '⏳';
      case 'queued': return '📋';
      case 'error': return '❌';
      default: return '❓';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="history-modal-overlay" onClick={onClose}>
      <div className="history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="microfrontend-badge react" title="This history modal is built with React 18">
          <span className="framework-icon">⚛️</span>
          <span className="framework-name">React</span>
        </div>
        
        <div className="history-modal-header">
          <h2>📜 Analysis History</h2>
          <button className="close-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="history-modal-content">
          {error && (
            <div className="history-error">
              <span className="error-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {loading && history.length === 0 ? (
            <div className="history-loading">
              <div className="loading-spinner"></div>
              <p>Loading history...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="history-empty">
              <p>👻 No analyses yet</p>
              <p className="empty-subtitle">Your past code reviews will appear here</p>
            </div>
          ) : (
            <>
              <div className="history-stats">
                <span>Total analyses: {total}</span>
                {total > 0 && (
                  <button 
                    className="clear-history-button" 
                    onClick={handleClearHistory}
                    disabled={loading}
                  >
                    🗑️ Clear All
                  </button>
                )}
              </div>

              <div className="history-list">
                {history.map((item) => (
                  <div 
                    key={item.id} 
                    className={`history-item ${item.status}`}
                    onClick={() => handleLoadAnalysis(item)}
                  >
                    <div className="history-item-header">
                      <span className="status-icon">{getStatusIcon(item.status)}</span>
                      <span className="filename">{item.filename}</span>
                      <span className="language-badge">{item.language}</span>
                    </div>
                    
                    <div className="history-item-meta">
                      <span className="date">{formatDate(item.created_at)}</span>
                      {item.issue_count > 0 && (
                        <span className="issue-count">{item.issue_count} issues</span>
                      )}
                    </div>

                    {item.summary && (
                      <p className="history-item-summary">{item.summary}</p>
                    )}
                  </div>
                ))}
              </div>

              {hasMore && (
                <div className="history-pagination">
                  <button 
                    onClick={() => setPage(p => p - 1)} 
                    disabled={page === 1 || loading}
                  >
                    ← Previous
                  </button>
                  <span>Page {page}</span>
                  <button 
                    onClick={() => setPage(p => p + 1)} 
                    disabled={!hasMore || loading}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
