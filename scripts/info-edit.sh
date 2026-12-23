#!/bin/sh
# Usage: sh scripts/info-edit.sh on|off   (adds or removes the staff Edit button on every Info Board page)
cd "$(dirname "$0")/.."
TAG='<script src="SRC" data-info-edit></script>'
for f in info/index.html info/*/index.html; do
  sed -i '/data-info-edit/d' "$f"
  if [ "$1" = on ]; then
    case "$f" in info/index.html) src=edit.js;; *) src=../edit.js;; esac
    sed -i "s#</body>#$(echo "$TAG" | sed "s#SRC#$src#")\n</body>#" "$f"
  fi
done
if [ "$1" = on ]; then cp scripts/info-edit.js info/edit.js; else rm -f info/edit.js; fi
