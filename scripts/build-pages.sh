#!/usr/bin/env bash
# Build the static GitHub Pages site into docs/ (served from main/docs).
#
# GitHub Pages cannot run Next API routes, so for this flavour:
#  - app/api is moved aside during the build (restored afterwards),
#  - NEXT_PUBLIC_STATIC_EXPORT=1 turns on output:'export' + basePath,
#  - the client fetches CoinGecko + devnet RPCs directly.
# The server build (`npm run build`) is unaffected.
set -euo pipefail
cd "$(dirname "$0")/.."

API_BACKUP="$(mktemp -d)/api"
restore_api() {
  if [ -d "$API_BACKUP" ]; then
    rm -rf app/api
    mv "$API_BACKUP" app/api
  fi
}
trap restore_api EXIT

if [ -d app/api ]; then
  mv app/api "$API_BACKUP"
fi

rm -rf out
NEXT_PUBLIC_STATIC_EXPORT=1 npx next build

# Sync the export into docs/, preserving the markdown docs that live
# there. Remove previously generated site files first so stale
# hashed assets do not accumulate.
find docs -mindepth 1 ! -name '*.md' -exec rm -rf {} + 2>/dev/null || true
cp -r out/. docs/
touch docs/.nojekyll
rm -rf out

echo "Static site written to docs/ (index: docs/index.html)"
