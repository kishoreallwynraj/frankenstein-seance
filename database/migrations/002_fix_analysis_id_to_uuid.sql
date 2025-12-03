-- Migration: Change analyses.id from SERIAL to UUID
-- This fixes the mismatch between code (generating UUIDs) and schema (expecting integers)

BEGIN;

-- Step 1: Create new UUID column
ALTER TABLE analyses ADD COLUMN id_uuid UUID;

-- Step 2: Generate UUIDs for existing rows (if any)
UPDATE analyses SET id_uuid = uuid_generate_v4();

-- Step 3: Drop the old primary key constraint
ALTER TABLE analyses DROP CONSTRAINT analyses_pkey;

-- Step 4: Drop the old id column
ALTER TABLE analyses DROP COLUMN id;

-- Step 5: Rename id_uuid to id
ALTER TABLE analyses RENAME COLUMN id_uuid TO id;

-- Step 6: Set id as NOT NULL and add primary key
ALTER TABLE analyses ALTER COLUMN id SET NOT NULL;
ALTER TABLE analyses ADD PRIMARY KEY (id);

-- Step 7: Add default for new rows
ALTER TABLE analyses ALTER COLUMN id SET DEFAULT uuid_generate_v4();

COMMIT;
