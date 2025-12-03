-- Migration: Add queued_at timestamp for async analysis processing
-- Date: 2025-12-02
-- Author: Kiro
-- Purpose: Support async analysis flow by tracking when analysis was queued

-- ============================================================================
-- UP Migration
-- ============================================================================

BEGIN;

-- Add queued_at timestamp column to analyses table
ALTER TABLE analyses 
ADD COLUMN queued_at TIMESTAMP WITH TIME ZONE;

-- Add comment to document the column
COMMENT ON COLUMN analyses.queued_at IS 'Timestamp when analysis was queued for async processing';

-- Create index for queued_at to support queries filtering by queue time
CREATE INDEX idx_analyses_queued_at ON analyses(queued_at);

-- Update existing rows to set queued_at = created_at for historical data
-- This ensures existing analyses have a queued_at value
UPDATE analyses 
SET queued_at = created_at 
WHERE queued_at IS NULL;

COMMIT;

-- ============================================================================
-- DOWN Migration (Rollback)
-- ============================================================================

-- Uncomment to rollback:
-- BEGIN;
-- DROP INDEX IF EXISTS idx_analyses_queued_at;
-- ALTER TABLE analyses DROP COLUMN queued_at;
-- COMMIT;

-- ============================================================================
-- Verification
-- ============================================================================

-- Verify column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'analyses' AND column_name = 'queued_at';

-- Verify index was created
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'analyses' AND indexname = 'idx_analyses_queued_at';

-- Verify existing rows have queued_at populated
SELECT 
    COUNT(*) as total_analyses,
    COUNT(queued_at) as with_queued_at,
    COUNT(*) - COUNT(queued_at) as missing_queued_at
FROM analyses;
