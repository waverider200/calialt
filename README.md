# Calialt

Alternator and charging-electronics repair shop: customer portal, private back office, and database.

```
customer/             public site (request a repair, check status, accounts)
admin/                private back office (staff login only)
supabase/migrations/  database setup, applied in timestamp order
supabase/config.toml  Supabase project settings
```

## Connect Supabase to this repo
Supabase dashboard > Project Settings > Integrations > GitHub > Authorize GitHub > pick this repo.
Set **Working directory** to `.`, turn on **Deploy to production**, production branch `main`.
New files in `supabase/migrations/` then apply to the database when merged to `main`.
Never edit an applied migration; add a new file with a later timestamp.

## Host the sites
Connect this repo to Netlify or Cloudflare Pages twice: one site with publish directory `customer`,
one with `admin` (use a hard-to-guess site name for admin). No build command.
Then in Supabase > Authentication > URL Configuration set Site URL to the customer site and add both
site addresses with `/**` under Redirect URLs.

## Notes
Only the public anon key is in the code (safe by design). Never commit service-role keys or DB passwords.
Edit the `SITE` block at the top of `customer/index.html` to add phone, address and hours.
