#!/bin/bash

# Destroy script for Frankenstein's Séance infrastructure
set -e

echo "💀 Frankenstein's Séance - Infrastructure Destruction"
echo "===================================================="
echo ""
echo "⚠️  WARNING: This will destroy all infrastructure resources!"
echo "⚠️  This action cannot be undone!"
echo ""

read -p "Are you sure you want to destroy the stack? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "❌ Destruction cancelled"
    exit 0
fi

echo ""
echo "🔥 Destroying stack..."
npm run destroy -- --force

echo ""
echo "✅ Stack destroyed successfully"
echo "💀 Frankenstein's Séance has been laid to rest"
