#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════
# Serverless E-Commerce Platform - Deployment Script
# ═══════════════════════════════════════════════════════════════════════

set -e

ENV=${1:-dev}
REGION=${2:-us-east-1}

echo "═══════════════════════════════════════════════════════════════"
echo "  Deploying Serverless E-Commerce Platform"
echo "  Environment: $ENV"
echo "  Region: $REGION"
echo "═══════════════════════════════════════════════════════════════"

# ─── Step 1: Install Lambda Dependencies ─────────────────────────────
echo ""
echo "📦 Step 1: Installing Lambda dependencies..."

cd "$(dirname "$0")/../infrastructure"

for dir in lambda/products lambda/basket lambda/ordering lambda/shared/nodejs; do
  echo "  → Installing dependencies for $dir..."
  cd "$dir"
  npm install --production
  cd -
done

# ─── Step 2: Build CDK TypeScript ────────────────────────────────────
echo ""
echo "🔨 Step 2: Building CDK TypeScript..."
npm install
npm run build

# ─── Step 3: CDK Bootstrap (first time only) ────────────────────────
echo ""
echo "🚀 Step 3: Bootstrapping CDK (if needed)..."
npx cdk bootstrap aws://$CDK_DEFAULT_ACCOUNT/$REGION --context env=$ENV 2>/dev/null || true

# ─── Step 4: Synthesize CloudFormation Templates ─────────────────────
echo ""
echo "📋 Step 4: Synthesizing CloudFormation templates..."
npx cdk synth --context env=$ENV

# ─── Step 5: Deploy All Stacks ──────────────────────────────────────
echo ""
echo "🚀 Step 5: Deploying all stacks..."
npx cdk deploy --all --context env=$ENV --require-approval never

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "  ✅ Deployment Complete!"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "Next steps:"
echo "  1. Check the CloudFormation outputs for API URLs"
echo "  2. Update the frontend .env with the API Gateway URL"
echo "  3. Deploy the frontend: cd frontend && npm run build"
echo "  4. Upload to S3: aws s3 sync dist/ s3://\$BUCKET_NAME"
