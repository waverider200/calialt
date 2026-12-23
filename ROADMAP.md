# Roadmap (ideas for later versions)

- **"I did not get my email"**: a Resend button on the sign-up and sign-in pages (Supabase can resend the confirmation), with a short note to check spam.
- **Own email sender**: set up custom SMTP in Supabase (Resend, Brevo or similar) so confirmation and reset emails reach any address, not only team members.
- **Customer alerts**: email or text when a quote is ready, the unit is ready for pickup, or the unclaimed clock starts. Needs a sending service (cost).
- **Storage fee**: add the amount in admin Settings once decided, and show it on quotes.
- **Spam protection**: CAPTCHA or rate limiting on guest ID creation.
- **Staff email**: replace the test staff email with the real owner email.

## Turning email accounts back on
Email sign-up and sign-in are hidden (`EMAIL_ACCOUNTS = false` in `apps/customer/src/content.js`). To turn them on: set up custom SMTP in Supabase (Authentication, SMTP settings), turn "Confirm email" back on, then set the flag to true.

## Accounts (current design)
One account type: customer ID + PIN, no email or password. Customers create it on the site, or staff create it at the counter. Lost PINs are reset by staff in the back office. Later idea: text or email a reset code once email/SMS sending is set up.

## Beyond-repair choice buttons (planned, owner request 2026-12-23)
Customer gets two buttons when a unit is marked beyond repair (pick up / leave with Calialt); owner is notified of the choice; pickup asks for a date and time. Details and the owner's draft Info Board wording: docs/info-drafts/beyond-repair.md. The Info Board page /info/beyond-repair/ should not describe the buttons until they exist.

## Built from the Info Board drafts (2026-12-23)
Drop-off and pickup appointment windows (back office Appointments tab; customers pick from them), "I dropped it off" button with photo, beyond-repair choice buttons with pickup booking, quote estimated time field, and a clearer customer account (repair cards with a plain next step). Window length is 20 minutes (the owner's latest figure; earlier text said 25).
