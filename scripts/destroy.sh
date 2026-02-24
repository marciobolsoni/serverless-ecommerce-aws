#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════
# Serverless E-Commerce Platform - Destroy/Cleanup Script
# ═══════════════════════════════════════════════════════════════════════

set -e

ENV=${1:-dev}

echo "═══════════════════════════════════════════════════════════════"
echo "  ⚠️  Destroying Serverless E-Commerce Platform"
echo "  Environment: $ENV"
echo "═══════════════════════════════════════════════════════════════"
echo ""
read -p "Are you sure you want to destroy all resources? (y/N): " confirm

if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
  echo "Aborted."
  exit 0
fi

cd "$(dirname "$0")/../infrastructure"

echo ""
echo "🗑️  Destroying all CDK stacks..."
npx cdk destroy --all --context env=$ENV --force

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "  ✅ All resources destroyed successfully!"
echo "═══════════════════════════════════════════════════════════════"
