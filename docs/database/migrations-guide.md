# Database Migrations

This directory contains database migration scripts for schema changes.

## Migration Naming Convention

Migrations should be named with the following format:
```
YYYYMMDD_HHMMSS_description.sql
```

Example: `20241125_143000_add_user_preferences.sql`

## Migration Template

```sql
-- Migration: [Description]
-- Date: YYYY-MM-DD
-- Author: [Name]

-- ============================================================================
-- UP Migration
-- ============================================================================

BEGIN;

-- Your schema changes here
-- Example:
-- ALTER TABLE analyses ADD COLUMN new_field TEXT;
-- CREATE INDEX idx_analyses_new_field ON analyses(new_field);

COMMIT;

-- ============================================================================
-- DOWN Migration (Rollback)
-- ============================================================================

-- Uncomment to rollback:
-- BEGIN;
-- ALTER TABLE analyses DROP COLUMN new_field;
-- COMMIT;

-- ============================================================================
-- Verification
-- ============================================================================

-- Add verification queries to ensure migration succeeded
-- SELECT column_name FROM information_schema.columns 
-- WHERE table_name = 'analyses' AND column_name = 'new_field';
```

## Running Migrations

### Manual Execution
```bash
# Apply migration
psql -U postgres -d frankenstein_seance -f migrations/20241125_143000_add_user_preferences.sql

# Verify
psql -U postgres -d frankenstein_seance -c "SELECT * FROM analyses LIMIT 1;"
```

### Automated Migration Tool (Future)
Consider using a migration tool like:
- [node-pg-migrate](https://github.com/salsita/node-pg-migrate)
- [Flyway](https://flywaydb.org/)
- [Liquibase](https://www.liquibase.org/)

## Best Practices

1. **Always use transactions** - Wrap changes in BEGIN/COMMIT
2. **Test on development first** - Never run untested migrations on production
3. **Backup before migrating** - Always backup production database
4. **Include rollback** - Document how to undo the migration
5. **Verify after migration** - Include verification queries
6. **Keep migrations small** - One logical change per migration
7. **Document breaking changes** - Note any API or application changes needed

## Migration Checklist

Before running a migration:
- [ ] Tested on local database
- [ ] Tested on development environment
- [ ] Backup created
- [ ] Rollback plan documented
- [ ] Application code updated (if needed)
- [ ] Team notified
- [ ] Maintenance window scheduled (if needed)

After running a migration:
- [ ] Verification queries passed
- [ ] Application tested
- [ ] Monitoring checked for errors
- [ ] Documentation updated
- [ ] Migration logged in tracking system
