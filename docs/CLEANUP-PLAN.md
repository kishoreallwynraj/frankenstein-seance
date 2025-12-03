# Repository Cleanup Plan

## Overview

This document categorizes all temporary, debugging, and completion files to prepare the repository for GitHub submission.

---

## Files to KEEP (Production & Documentation)

### Core Documentation
- ✅ README.md
- ✅ ARCHITECTURE.md
- ✅ BLOG-POST.md
- ✅ LICENSE (if exists)
- ✅ .gitignore

### Kiro Feature Documentation (Hackathon Submission)
- ✅ KIRO-FEATURES-DOCUMENTATION.md
- ✅ KIRO-COMPARISON-VISUAL.md
- ✅ KIRO-HACKATHON-SUBMISSION.md
- ✅ KIRO-IMPACT-SUMMARY.md

### Deployment & Setup Guides
- ✅ DEPLOYMENT-GUIDE.md
- ✅ INIT-DATABASE-GUIDE.md
- ✅ build-and-deploy-frontend.sh
- ✅ deploy-frontend.sh
- ✅ build-frontend.sh
- ✅ deploy-infrastructure.sh
- ✅ init-db-final.sh

### Kiro Specs (Show Spec-Driven Development)
- ✅ .kiro/specs/frankenstein-seance/requirements.md
- ✅ .kiro/specs/frankenstein-seance/design.md
- ✅ .kiro/specs/frankenstein-seance/tasks.md

### Kiro Steering Documents (Show Conventions)
- ✅ .kiro/steering/*.md (all steering documents)

### Kiro Hooks (Show Automation)
- ✅ .kiro/hooks/*.kiro.hook (all hooks)
- ✅ .kiro/hooks/README.md

### Kiro Settings
- ✅ .kiro/settings/mcp.json

### Source Code (All Production Code)
- ✅ frontend/** (all source files)
- ✅ backend/** (all source files)
- ✅ services/** (all source files)
- ✅ infrastructure/** (all source files)
- ✅ database/** (schema, migrations, seed files)
- ✅ sample-codes/** (sample code files)

### Component-Specific Documentation
- ✅ backend/*/README.md
- ✅ frontend/*/README.md
- ✅ services/*/README.md
- ✅ infrastructure/README.md
- ✅ database/README.md

---

## Files to DELETE (Temporary/Debugging/Completion)

### Task Completion Files (Internal tracking)
```
TASK-*.md (all task completion files)
*-COMPLETION.md
*-COMPLETE.md
*-SUCCESS.md
*-SUMMARY.md (except KIRO-IMPACT-SUMMARY.md)
*-STATUS.md
*-VERIFIED.md
```

### Debugging & Fix Documentation
```
*-FIX.md
*-ISSUE.md
*-DEBUG.md
*-DIAGNOSIS.md
*-ERROR*.md
*-PROBLEM*.md
LAMBDA-ASYNC-ISSUE.md
ANALYSIS-FLOW-DEBUG.md
WEBSOCKET-*.md (debugging docs)
SAMPLE-SELECTION-*.md
DATABASE-SCHEMA-FIX-*.md
POLYGLOT-*-RESULTS.md
API-GATEWAY-TIMEOUT-*.md
TIMEOUT-ROOT-CAUSE-*.md
```

### Docs Update Tracking
```
DOCS-UPDATE-*.md
DOCUMENTATION-*.md (except main docs)
```

### Test/Diagnostic Scripts
```
test-*.sh
test-*.js
check-*.sh
check-*.js
check-*.ts
diagnose-*.js
monitor-*.sh
verify-*.sh
fix-*.sh
apply-*.sh
apply-*.ts
run-*.ts
```

### Temporary HTML Test Files
```
*.html (in root and frontend dirs, except production builds)
diagnostic.html
test.html
theme-test.html
stitching-demo.html
test-integration.html
test-sample-selection.html
```

### Architecture Work Files
```
ARCHITECTURE-*-COMPLETE.md
ARCHITECTURE-DIAGRAM-*.md
ARCHITECTURE-VISUAL-SUMMARY.md
ARCHITECTURE-WORK-COMPLETE.md
generate-architecture-diagram.py
```

### Integration Test Status Files
```
backend/integration-tests/FINAL-STATUS.md
backend/integration-tests/READY-TO-TEST.md
backend/integration-tests/SETUP-COMPLETE-GUIDE.md
backend/integration-tests/TEST-RESULTS-TEMPLATE.md
INTEGRATION-TESTS-HELPER-SCRIPTS.md
BACKEND-INTEGRATION-TESTS-COMPLETE.md
```

### Deployment Status/Success Files
```
DEPLOYMENT-SUCCESS.md
DEPLOYMENT-STATUS.md
DEPLOYMENT-ERROR-RESOLVED.md
DEPLOYMENT-FIX.md
```

### Frontend Work Tracking
```
frontend/*/TASK-*.md
frontend/*/FIX-*.md
frontend/*/DEBUGGING.md
frontend/*/PROPERTY-FIX.md
frontend/*/JIT-COMPILER-FIX.md
frontend/*/BUTTON-FIX.md
frontend/*/SUCCESS-SUMMARY.md
frontend/*/FIXED-SUMMARY.md
frontend/*/VERIFICATION.md
frontend/*/INTEGRATION-SUMMARY.md
frontend/*/THEME-*.md
frontend/*/STITCHING-*.md
frontend/*/VISUAL-INDICATORS-SUMMARY.md
```

### Infrastructure Tracking
```
infrastructure/INFRASTRUCTURE-*.md
infrastructure/TASK-*.md
infrastructure/POLYGLOT-SERVICES-*.md
infrastructure/SECRETS-MANAGER-INTEGRATION.md
infrastructure/HEALTH-CHECK-UPDATE.md
infrastructure/DEPLOYMENT-AUTOMATION.md
```

### Service Tracking
```
services/*/TASK-COMPLETION.md
services/*/DEPENDENCIES-UPDATE.md
```

### Database Tracking
```
database/SEED-QUICK-START.md
database/RDS-QUICK-START.md
database/QUICK-REFERENCE.md
database/test-seed.sh
database/test-schema.sql
```

### Kiro Internal Docs
```
KIRO-DOCS-UPDATED.md
KIRO-HOOKS-CORRECTION.md
HOOKS-CREATED.md
```

### Hackathon Work Tracking
```
HACKATHON-ARCHITECTURE-SUMMARY.md
DOCUMENTATION-INDEX.md
```

### Cleanup/Maintenance Scripts
```
cleanup-*.sh
clean-and-deploy.sh
force-cache-clear.sh
extend-filesystem.sh
expand-ec2-disk.sh
```

### Cache/Browser Issue Docs
```
CACHE-CLEAR-INSTRUCTIONS.md
BROWSER-CACHE-ISSUE.md
```

### Async Analysis Spec (Secondary spec, keep main one)
```
.kiro/specs/async-analysis/* (optional: could keep to show iterative development)
```

---

## Files to MOVE to /docs (Optional Archive)

If you want to keep some debugging history for reference:

```
docs/development-history/
├── task-completions/
│   └── TASK-*.md
├── debugging/
│   └── *-FIX.md, *-ISSUE.md
└── deployment-notes/
    └── DEPLOYMENT-*.md
```

---

## Cleanup Commands

### Step 1: Create docs archive (optional)
```bash
mkdir -p docs/development-history/{task-completions,debugging,deployment-notes}
```

### Step 2: Delete temporary files
```bash
# Task completion files
rm -f TASK-*.md
rm -f *-COMPLETION.md
rm -f *-COMPLETE.md (except FRANKENSTEIN-SEANCE-COMPLETE.md if you want to keep it)

# Debugging files
rm -f *-FIX.md
rm -f *-ISSUE.md
rm -f *-DEBUG.md
rm -f *-DIAGNOSIS.md
rm -f *-ERROR*.md
rm -f LAMBDA-ASYNC-ISSUE.md
rm -f ANALYSIS-FLOW-DEBUG.md
rm -f WEBSOCKET-*.md
rm -f SAMPLE-SELECTION-*.md
rm -f DATABASE-SCHEMA-FIX-*.md
rm -f POLYGLOT-*-RESULTS.md
rm -f API-GATEWAY-TIMEOUT-*.md
rm -f TIMEOUT-ROOT-CAUSE-*.md

# Docs update tracking
rm -f DOCS-UPDATE-*.md
rm -f DOCUMENTATION-*.md

# Test scripts
rm -f test-*.sh test-*.js
rm -f check-*.sh check-*.js check-*.ts
rm -f diagnose-*.js
rm -f monitor-*.sh
rm -f verify-*.sh
rm -f fix-*.sh
rm -f apply-*.sh apply-*.ts
rm -f run-*.ts

# Test HTML files
rm -f diagnostic.html test.html theme-test.html
rm -f stitching-demo.html test-integration.html
rm -f test-sample-selection.html
rm -f frontend/*/diagnostic.html
rm -f frontend/*/test.html

# Architecture work files
rm -f ARCHITECTURE-*-COMPLETE.md
rm -f ARCHITECTURE-DIAGRAM-*.md
rm -f ARCHITECTURE-VISUAL-SUMMARY.md
rm -f ARCHITECTURE-WORK-COMPLETE.md
rm -f generate-architecture-diagram.py

# Integration test status
rm -f backend/integration-tests/FINAL-STATUS.md
rm -f backend/integration-tests/READY-TO-TEST.md
rm -f backend/integration-tests/SETUP-COMPLETE-GUIDE.md
rm -f backend/integration-tests/TEST-RESULTS-TEMPLATE.md
rm -f INTEGRATION-TESTS-HELPER-SCRIPTS.md
rm -f BACKEND-INTEGRATION-TESTS-COMPLETE.md

# Deployment status
rm -f DEPLOYMENT-SUCCESS.md
rm -f DEPLOYMENT-STATUS.md
rm -f DEPLOYMENT-ERROR-RESOLVED.md
rm -f DEPLOYMENT-FIX.md

# Frontend tracking
rm -f frontend/*/TASK-*.md
rm -f frontend/*/FIX-*.md
rm -f frontend/*/DEBUGGING.md
rm -f frontend/*/SUCCESS-SUMMARY.md
rm -f frontend/*/FIXED-SUMMARY.md
rm -f frontend/*/VERIFICATION.md
rm -f frontend/*/INTEGRATION-SUMMARY.md
rm -f frontend/*/THEME-*.md
rm -f frontend/*/STITCHING-*.md
rm -f frontend/*/VISUAL-INDICATORS-SUMMARY.md

# Infrastructure tracking
rm -f infrastructure/INFRASTRUCTURE-*.md
rm -f infrastructure/TASK-*.md
rm -f infrastructure/POLYGLOT-SERVICES-*.md
rm -f infrastructure/SECRETS-MANAGER-INTEGRATION.md
rm -f infrastructure/HEALTH-CHECK-UPDATE.md
rm -f infrastructure/DEPLOYMENT-AUTOMATION.md

# Service tracking
rm -f services/*/TASK-COMPLETION.md
rm -f services/*/DEPENDENCIES-UPDATE.md

# Database tracking
rm -f database/SEED-QUICK-START.md
rm -f database/RDS-QUICK-START.md
rm -f database/QUICK-REFERENCE.md
rm -f database/test-seed.sh
rm -f database/test-schema.sql

# Kiro internal
rm -f KIRO-DOCS-UPDATED.md
rm -f KIRO-HOOKS-CORRECTION.md
rm -f HOOKS-CREATED.md

# Hackathon tracking
rm -f HACKATHON-ARCHITECTURE-SUMMARY.md
rm -f DOCUMENTATION-INDEX.md

# Cleanup scripts
rm -f cleanup-*.sh
rm -f clean-and-deploy.sh
rm -f force-cache-clear.sh
rm -f extend-filesystem.sh
rm -f expand-ec2-disk.sh

# Cache issues
rm -f CACHE-CLEAR-INSTRUCTIONS.md
rm -f BROWSER-CACHE-ISSUE.md

# Misc
rm -f DISK-SPACE-*.md
rm -f EC2-INCREASE-DISK-SPACE.md
```

### Step 3: Clean up frontend test files
```bash
find frontend -name "diagnostic.html" -delete
find frontend -name "test.html" -delete
find frontend -name "*.test.html" -delete
```

### Step 4: Review and commit
```bash
git status
git add -A
git commit -m "Clean up temporary and debugging files"
```

---

## Final Repository Structure

```
frankenstein-seance/
├── README.md
├── ARCHITECTURE.md
├── BLOG-POST.md
├── DEPLOYMENT-GUIDE.md
├── INIT-DATABASE-GUIDE.md
├── KIRO-FEATURES-DOCUMENTATION.md
├── KIRO-COMPARISON-VISUAL.md
├── KIRO-HACKATHON-SUBMISSION.md
├── KIRO-IMPACT-SUMMARY.md
├── .kiro/
│   ├── specs/frankenstein-seance/
│   ├── steering/
│   ├── hooks/
│   └── settings/
├── frontend/
│   ├── shell-react/
│   ├── header-vue/
│   ├── uploader-svelte/
│   ├── personas-angular/
│   └── results-solid/
├── backend/
│   ├── orchestrator/
│   ├── upload-handler/
│   ├── history-handler/
│   ├── websocket-handler/
│   ├── analyze-handler/
│   ├── samples-handler/
│   ├── database/
│   └── integration-tests/
├── services/
│   ├── python-service/
│   ├── nodejs-service/
│   └── rust-service/
├── infrastructure/
├── database/
├── sample-codes/
└── deployment scripts (*.sh)
```

---

## Estimated Cleanup Impact

- **Files to delete**: ~150-200 temporary/debugging files
- **Repository size reduction**: ~30-40%
- **Improved clarity**: Focus on production code and key documentation
- **Better first impression**: Clean, professional repository

---

## Next Steps

1. Review this plan
2. Run cleanup commands (or use the automated script below)
3. Test that nothing breaks
4. Commit changes
5. Push to GitHub

