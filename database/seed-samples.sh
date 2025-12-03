#!/bin/bash
# Seed sample codes into database
# Usage: ./seed-samples.sh [environment]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== Frankenstein's Séance - Sample Codes Seeder ===${NC}\n"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing dependencies...${NC}"
    npm install
    echo ""
fi

# Check environment
ENV=${1:-development}
echo -e "${YELLOW}Environment: ${ENV}${NC}"

# Set database connection based on environment
if [ "$ENV" = "production" ]; then
    echo -e "${YELLOW}Using production database${NC}"
    # In production, credentials should come from environment variables or AWS Secrets Manager
    if [ -z "$DB_HOST" ]; then
        echo -e "${RED}Error: DB_HOST not set for production${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}Using local database${NC}"
    # Default local development settings
    export DB_HOST=${DB_HOST:-localhost}
    export DB_PORT=${DB_PORT:-5432}
    export DB_NAME=${DB_NAME:-frankenstein_seance}
    export DB_USER=${DB_USER:-postgres}
    export DB_PASSWORD=${DB_PASSWORD:-postgres}
fi

echo ""
echo -e "${YELLOW}Database connection:${NC}"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo ""

# Confirm before proceeding
read -p "Proceed with seeding? (y/N) " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Seeding cancelled${NC}"
    exit 0
fi

# Run seed script
echo -e "${GREEN}Running seed script...${NC}\n"
npm run seed

echo -e "\n${GREEN}=== Seeding Complete ===${NC}"
