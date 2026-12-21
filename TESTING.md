# Test Calialt with a fake customer

You need the two site folders online first (see "Put the sites online" in README.md, or use the
ready-made zips: drag each unzipped folder onto https://app.netlify.com/drop).

## A. Customer side (no account, fastest)
1. Open the customer site > **Get a customer ID**. Type any fake phone number > Create.
2. Write down the customer ID and PIN (the PIN is shown once).
3. **Start a repair**: the ID and PIN are already filled in. Enter a machine and a problem > Send.
4. You get an order ID and a printable tag (QR code). The order is "Request received".
5. **Check status** shows it with the order ID and PIN. The "I have a customer ID" tab lists all repairs.

## B. Back office
1. Open the admin site and sign in with your staff email and password.
2. **Orders**: your fake order is there. Click it.
3. Set the status to *Dropped off*, then *Quote sent*, put a quote amount in, press **Save**.
4. Back on the customer site, check status: the quote and an **Approve repair** button appear. Approve it.
5. In admin, add a part cost, send a chat reply, move the status along to *Ready for pickup*, then *Picked up*.
6. **Warranties** now lists the unit with 30 days left.
7. **Dashboard** fills in: open orders, margin, revenue once you press **Mark paid**.
8. Try the "beyond repair" path: make a second repair, set it to *Beyond repair*, then *Left for parts*.
9. **New order** creates a walk-in with no phone or email and prints a tag with a PIN.

## C. Account sign-up (optional)
Supabase asks new users to confirm their email by default, and the free email sender is very limited.
To test quickly: Supabase > Authentication > Providers > Email > turn off **Confirm email**.
Turn it back on before real customers sign up.

## Before real customers
- Replace the test staff email with one you own.
- Fill in phone, email, address and hours in `apps/customer/src/content.js`.
- Set the storage fee in admin Settings.
- In Supabase > Authentication > URL Configuration, set Site URL to the customer site and add both site addresses with `/**`.
- Delete the fake orders and customers you made while testing.
