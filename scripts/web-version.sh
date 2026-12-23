#!/bin/sh
# Prints the web version: <package version>+<8-char hash of everything that goes into the site>
cd "$(dirname "$0")/.."
V=$(node -p "require('./package.json').version")
H=$(find apps shared forums scripts supabase/migrations package.json package-lock.json netlify.toml -type f \
  -not -path '*/node_modules/*' -not -path '*/dist/*' | LC_ALL=C sort | xargs sha256sum | sha256sum | cut -c1-8)
echo "$V+$H"
