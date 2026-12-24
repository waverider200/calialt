#!/bin/sh
# Builds everything into _site for Cloudflare: customer at /, back office at /admin/, info board at /info/
# Set CUSTOMER_SITE_URL (for example https://calialt.org/) in the Cloudflare build settings so printed QR tags open the site.
set -e
VITE_BASE=/ npm run build -w apps/customer
VITE_BASE=/admin/ VITE_CUSTOMER_SITE_URL="${CUSTOMER_SITE_URL:-/}" npm run build -w apps/admin
rm -rf _site && mkdir _site
cp -r apps/customer/dist/. _site/
mkdir _site/admin && cp -r apps/admin/dist/. _site/admin/
cp -r info _site/info
# Unknown addresses show 404.html; the app is copied there so deep links like /account and /admin/orders/CA-26-0001 open the app.
node scripts/spa-fallback.mjs _site _site/admin
rm -f _site/admin/_redirects
printf '/forums  /info/  301\n/forums/*  /info/  301\n' > _site/_redirects
VER=$(sh scripts/web-version.sh)
printf '{"app":"calialt-web","version":"%s","built":"%s"}\n' "$VER" "$(date -u +%Y-%m-%dT%H:%MZ)" > _site/version.json
