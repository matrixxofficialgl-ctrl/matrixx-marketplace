#!/usr/bin/env bash
# MATRIXX Global storefront - production deployment.
#
# Requires a Cloudflare API token with Cloudflare Pages Edit for the target
# account. The Pages project already exists: matrixx-marketplace
set -euo pipefail

PROJECT="${PAGES_PROJECT:-matrixx-marketplace}"
BRANCH="${GIT_BRANCH:-main}"

echo "==> Restoring binary image assets"
node tools/decode-images.mjs

echo "==> Deploying to Cloudflare Pages project: $PROJECT"
npx wrangler pages deploy . --project-name "$PROJECT" --branch "$BRANCH" --commit-dirty=true

echo "==> Done. Attach the custom domain in the Cloudflare dashboard:"
echo "    Pages > $PROJECT > Custom domains > marketplace.matrixxcrm.online"
