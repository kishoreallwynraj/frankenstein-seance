-- Frankenstein's Séance Database Schema
-- PostgreSQL 15+

-- Enable UUID extension for session IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- SESSIONS TABLE
-- ============================================================================
-- Tracks anonymous user sessions for analysis history
CREATE TABLE IF NOT EXISTS sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_accessed TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Metadata
    user_agent TEXT,
    ip_address INET,
    
    CONSTRAINT sessions_created_at_check CHECK (created_at <= CURRENT_TIMESTAMP)
);

-- Index for session cleanup queries
CREATE INDEX idx_sessions_created_at ON sessions(created_at);
CREATE INDEX idx_sessions_last_accessed ON sessions(last_accessed);

-- ============================================================================
-- ANALYSES TABLE
-- ============================================================================
-- Stores code analysis results with persona responses and synthesis
CREATE TABLE IF NOT EXISTS analyses (
    id SERIAL PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES sessions(session_id) ON DELETE CASCADE,
    
    -- Code metadata
    filename VARCHAR(255) NOT NULL,
    language VARCHAR(50) NOT NULL,
    code_content TEXT NOT NULL,  -- Encrypted with AWS KMS
    file_size INTEGER NOT NULL,
    
    -- Analysis results (stored as JSONB for flexibility)
    initial_analysis JSONB,  -- Initial AI analysis with identified issues
    persona_responses JSONB,  -- Array of persona responses
    synthesis JSONB,  -- Final synthesis and recommendations
    
    -- Processing metadata
    status VARCHAR(50) DEFAULT 'processing' CHECK (status IN ('queued', 'processing', 'complete', 'error')),
    error_message TEXT,
    processing_time_ms INTEGER,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    queued_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- Constraints
    CONSTRAINT analyses_file_size_check CHECK (file_size > 0 AND file_size <= 10485760),  -- Max 10MB
    CONSTRAINT analyses_language_check CHECK (language IN ('python', 'javascript', 'typescript', 'java', 'c', 'cpp', 'rust', 'go')),
    CONSTRAINT analyses_processing_time_check CHECK (processing_time_ms >= 0)
);

-- Indexes for common queries
CREATE INDEX idx_analyses_session_id ON analyses(session_id, created_at DESC);
CREATE INDEX idx_analyses_created_at ON analyses(created_at);
CREATE INDEX idx_analyses_queued_at ON analyses(queued_at);
CREATE INDEX idx_analyses_status ON analyses(status);
CREATE INDEX idx_analyses_language ON analyses(language);

-- GIN index for JSONB queries (if needed for searching within results)
CREATE INDEX idx_analyses_initial_analysis ON analyses USING GIN (initial_analysis);
CREATE INDEX idx_analyses_persona_responses ON analyses USING GIN (persona_responses);
CREATE INDEX idx_analyses_synthesis ON analyses USING GIN (synthesis);

-- ============================================================================
-- SAMPLE_CODES TABLE
-- ============================================================================
-- Pre-built code samples for quick demos
CREATE TABLE IF NOT EXISTS sample_codes (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    language VARCHAR(50) NOT NULL,
    issue_type VARCHAR(100) NOT NULL,  -- memory_leak, security, performance, code_smell, legacy
    code_content TEXT NOT NULL,
    expected_issues JSONB,  -- Pre-defined issues for consistent demos
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Constraints
    CONSTRAINT sample_codes_language_check CHECK (language IN ('python', 'javascript', 'typescript', 'java', 'c', 'cpp', 'rust', 'go')),
    CONSTRAINT sample_codes_issue_type_check CHECK (issue_type IN ('memory_leak', 'security', 'performance', 'code_smell', 'legacy'))
);

-- Index for sample code queries
CREATE INDEX idx_sample_codes_language ON sample_codes(language);
CREATE INDEX idx_sample_codes_issue_type ON sample_codes(issue_type);
CREATE INDEX idx_sample_codes_is_active ON sample_codes(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- WEBSOCKET_CONNECTIONS TABLE (Optional)
-- ============================================================================
-- Tracks active WebSocket connections for real-time updates
CREATE TABLE IF NOT EXISTS websocket_connections (
    connection_id VARCHAR(255) PRIMARY KEY,
    session_id UUID REFERENCES sessions(session_id) ON DELETE CASCADE,
    analysis_id INTEGER REFERENCES analyses(id) ON DELETE CASCADE,
    connected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_ping TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT websocket_connections_connection_id_check CHECK (connection_id <> '')
);

-- Index for connection cleanup
CREATE INDEX idx_websocket_connections_last_ping ON websocket_connections(last_ping);
CREATE INDEX idx_websocket_connections_session_id ON websocket_connections(session_id);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update last_accessed timestamp on sessions
CREATE OR REPLACE FUNCTION update_session_last_accessed()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE sessions 
    SET last_accessed = CURRENT_TIMESTAMP 
    WHERE session_id = NEW.session_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update session last_accessed when analysis is created
CREATE TRIGGER trigger_update_session_last_accessed
    AFTER INSERT ON analyses
    FOR EACH ROW
    EXECUTE FUNCTION update_session_last_accessed();

-- Function to cleanup old data (30 days)
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS TABLE(
    deleted_analyses INTEGER,
    deleted_sessions INTEGER,
    deleted_connections INTEGER
) AS $$
DECLARE
    v_deleted_analyses INTEGER;
    v_deleted_sessions INTEGER;
    v_deleted_connections INTEGER;
BEGIN
    -- Delete old analyses (cascades to related data)
    DELETE FROM analyses 
    WHERE created_at < NOW() - INTERVAL '30 days';
    GET DIAGNOSTICS v_deleted_analyses = ROW_COUNT;
    
    -- Delete orphaned sessions (no analyses and not accessed in 30 days)
    DELETE FROM sessions 
    WHERE last_accessed < NOW() - INTERVAL '30 days'
    AND NOT EXISTS (
        SELECT 1 FROM analyses WHERE analyses.session_id = sessions.session_id
    );
    GET DIAGNOSTICS v_deleted_sessions = ROW_COUNT;
    
    -- Delete stale WebSocket connections (older than 1 hour)
    DELETE FROM websocket_connections
    WHERE last_ping < NOW() - INTERVAL '1 hour';
    GET DIAGNOSTICS v_deleted_connections = ROW_COUNT;
    
    RETURN QUERY SELECT v_deleted_analyses, v_deleted_sessions, v_deleted_connections;
END;
$$ LANGUAGE plpgsql;

-- Function to get user's recent analyses
CREATE OR REPLACE FUNCTION get_recent_analyses(p_session_id UUID, p_limit INTEGER DEFAULT 10)
RETURNS TABLE(
    id INTEGER,
    filename VARCHAR(255),
    language VARCHAR(50),
    status VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE,
    processing_time_ms INTEGER,
    issue_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        a.id,
        a.filename,
        a.language,
        a.status,
        a.created_at,
        a.processing_time_ms,
        COALESCE(jsonb_array_length(a.initial_analysis->'issues'), 0)::INTEGER as issue_count
    FROM analyses a
    WHERE a.session_id = p_session_id
    ORDER BY a.created_at DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to get analysis statistics
CREATE OR REPLACE FUNCTION get_analysis_stats(p_session_id UUID)
RETURNS TABLE(
    total_analyses INTEGER,
    languages_analyzed TEXT[],
    avg_processing_time_ms INTEGER,
    total_issues_found INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::INTEGER as total_analyses,
        ARRAY_AGG(DISTINCT language) as languages_analyzed,
        AVG(processing_time_ms)::INTEGER as avg_processing_time_ms,
        SUM(COALESCE(jsonb_array_length(initial_analysis->'issues'), 0))::INTEGER as total_issues_found
    FROM analyses
    WHERE session_id = p_session_id
    AND status = 'complete';
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VIEWS
-- ============================================================================

-- View for analysis summary (without sensitive code content)
CREATE OR REPLACE VIEW analysis_summary AS
SELECT 
    a.id,
    a.session_id,
    a.filename,
    a.language,
    a.file_size,
    a.status,
    a.processing_time_ms,
    a.created_at,
    a.completed_at,
    COALESCE(jsonb_array_length(a.initial_analysis->'issues'), 0) as issue_count,
    COALESCE(jsonb_array_length(a.persona_responses), 0) as persona_count,
    (a.synthesis->>'summary') as synthesis_summary
FROM analyses a;

-- View for active sessions with analysis counts
CREATE OR REPLACE VIEW active_sessions AS
SELECT 
    s.session_id,
    s.created_at,
    s.last_accessed,
    COUNT(a.id) as analysis_count,
    MAX(a.created_at) as last_analysis_at
FROM sessions s
LEFT JOIN analyses a ON s.session_id = a.session_id
WHERE s.last_accessed > NOW() - INTERVAL '7 days'
GROUP BY s.session_id, s.created_at, s.last_accessed;

-- ============================================================================
-- INITIAL DATA
-- ============================================================================

-- Insert sample codes (will be populated by seed script)
-- This is just the structure; actual samples are in sample-codes/ directory

COMMENT ON TABLE sessions IS 'Anonymous user sessions for tracking analysis history';
COMMENT ON TABLE analyses IS 'Code analysis results with AI persona responses';
COMMENT ON TABLE sample_codes IS 'Pre-built code samples for quick demos';
COMMENT ON TABLE websocket_connections IS 'Active WebSocket connections for real-time updates';

COMMENT ON COLUMN analyses.code_content IS 'Encrypted code content (encrypted with AWS KMS)';
COMMENT ON COLUMN analyses.initial_analysis IS 'Initial AI analysis results as JSONB';
COMMENT ON COLUMN analyses.persona_responses IS 'Array of persona responses as JSONB';
COMMENT ON COLUMN analyses.synthesis IS 'Final synthesis and recommendations as JSONB';
COMMENT ON COLUMN analyses.queued_at IS 'Timestamp when analysis was queued for async processing';

-- ============================================================================
-- GRANTS (adjust based on your user setup)
-- ============================================================================

-- Example grants for application user
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO frankenstein_app;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO frankenstein_app;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO frankenstein_app;
