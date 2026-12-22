# Calialt

Alternator and charging-electronics repair shop: customer site, private back office, and database.
Both sites are React apps (Vite). Data lives in Supabase.

```
apps/customer/        public site (request a repair, check status, accounts)
apps/admin/           private back office (staff login only)
shared/               code both apps use: database client, formatting, tables, repair tag
supabase/migrations/  database setup, applied in timestamp order
legacy/               first single-file versions and the approved landing page draft
```

## Where to change things
| I want to... | Edit |
|---|---|
| Change site wording, phone, address, hours, warranty and unclaimed days, questions | `apps/customer/src/content.js` |
| Add a dashboard stat | new view in a migration, then one line in `apps/admin/src/config.js` |
| Add a status or settings field | `apps/admin/src/config.js` (plus a migration for new columns) |
| Add a database table or column | new file in `supabase/migrations/` |

## Run locally
```
npm install
npm run dev:customer     # http://localhost:5173
npm run dev:admin
npm run build            # builds both into apps/*/dist
```

## Connect Supabase to this repo
Supabase dashboard > Project Settings > Integrations > GitHub > Authorize GitHub > pick this repo.
Set **Working directory** to `.`, turn on **Deploy to production**, production branch `main`.
New files in `supabase/migrations/` then apply to the database when merged to `main`.
Never edit an applied migration; add a new file with a later timestamp.

## Host the sites (Netlify or Cloudflare Pages, two sites from this one repo)
| | Customer site | Admin site |
|---|---|---|
| Build command | `npm run build -w customer` | `npm run build -w admin` |
| Publish directory | `apps/customer/dist` | `apps/admin/dist` |

Leave "base directory" empty (the repo root). Use a hard-to-guess site name for admin.
Optional: on the admin site set the variable `VITE_CUSTOMER_SITE_URL` to the customer address so printed tags have a scannable QR.
Then in Supabase > Authentication > URL Configuration set Site URL to the customer site and add both
site addresses with `/**` under Redirect URLs.

## Notes
Only the public anon key is in the code (safe by design). Never commit service-role keys or DB passwords.

## Publishing on GitHub Pages
The workflow in `.github/workflows/pages.yml` builds both sites and publishes them whenever `main` changes:
- Customer site: `https://<owner>.github.io/<repo>/`
- Back office: `https://<owner>.github.io/<repo>/admin/`

One time setup: in the repo, go to Settings, Pages, and set Source to **GitHub Actions**. GitHub Pages on a free account needs a public repo (private repos need a paid plan). Nothing secret is in the code: the Supabase key in `shared/config.js` is the public one, and the data is protected inside Supabase.

## Repair tags and scanning
The QR code on a repair tag opens `<back office address>?order=<order ID>`. Scan it with a phone camera: after you sign in to the back office (your phone remembers the sign-in), that repair opens with the customer, unit, parts, history and messages. The address defaults to the `/admin/` folder next to the customer site (GitHub Pages). If the back office lives elsewhere, set `VITE_ADMIN_SITE_URL` when building the customer site.
