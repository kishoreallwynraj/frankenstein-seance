# Deployment Scripts

Essential scripts for deploying and managing Frankenstein's Séance.

## Infrastructure

- **deploy-infrastructure.sh** - Deploy AWS infrastructure using CDK
- **deploy-fresh.sh** - Complete fresh deployment (infrastructure + frontend)

## Frontend

- **build-frontend.sh** - Build all frontend microfrontends
- **deploy-frontend.sh** - Deploy frontend to S3/CloudFront
- **build-and-deploy-frontend.sh** - Build and deploy frontend in one step
- **deploy-frontend-with-backend.sh** - Deploy frontend with backend configuration

## Database

- **init-db-final.sh** - Initialize database schema and seed data

## Usage

### First Time Deployment
```bash
./scripts/deploy-fresh.sh
```

### Update Infrastructure Only
```bash
./scripts/deploy-infrastructure.sh
```

### Update Frontend Only
```bash
./scripts/build-and-deploy-frontend.sh
```

### Initialize Database
```bash
./scripts/init-db-final.sh
```

## Notes

- All scripts should be run from the repository root
- Ensure AWS credentials are configured before running
- Check individual script files for specific requirements
