#!/bin/sh
# Builds everything into _site for Netlify: customer at /, back office at /admin/, info board at /info/
set -e
VITE_BASE=/ npm run build -w apps/customer
VITE_BASE=/admin/ VITE_CUSTOMER_SITE_URL="${URL:-/}" npm run build -w apps/admin
rm -rf _site && mkdir _site
cp -r apps/customer/dist/. _site/
mkdir _site/admin && cp -r apps/admin/dist/. _site/admin/
cp -r info _site/info
printf '/forums  /info/  301\n/forums/*  /info/  301\n/admin/*  /admin/index.html  200\n/*  /index.html  200\n' > _site/_redirects
VER=$(sh scripts/web-version.sh)
N=$(printf 'v%05d' "${CALIALT_WEB_NUMBER:-0}")
printf '{"app":"calialt-web","number":"%s","version":"%s","built":"%s"}\n' "$N" "$VER" "$(date -u +%Y-%m-%dT%H:%MZ)" > _site/version.json
