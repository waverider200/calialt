// GitHub Pages shows 404.html for page addresses it does not know (like /account). Copy index.html there so the app opens instead.
import { copyFileSync } from 'node:fs'
for (const dir of process.argv.slice(2)) copyFileSync(`${dir}/index.html`, `${dir}/404.html`)
