#!/bin/sh
# Builds everything into _site for Netlify: customer at /, back office at /admin/, forums at /forums/
set -e
VITE_BASE=/ npm run build -w apps/customer
VITE_BASE=/admin/ VITE_CUSTOMER_SITE_URL="${URL:-/}" npm run build -w apps/admin
rm -rf _site && mkdir _site
cp -r apps/customer/dist/. _site/
mkdir _site/admin && cp -r apps/admin/dist/. _site/admin/
cp -r forums _site/forums
printf '/admin/*  /admin/index.html  200\n/*  /index.html  200\n' > _site/_redirects
VER=$(sh scripts/web-version.sh)
printf '{"app":"calialt-web","version":"%s","built":"%s"}\n' "$VER" "$(date -u +%Y-%m-%dT%H:%MZ)" > _site/version.json
