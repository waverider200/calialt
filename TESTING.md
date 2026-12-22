# Checking that everything works

**Fast way:** sign in to the back office, open the **System check** tab and press **Run the check**. It makes a fake customer, runs the whole flow on your real database, and deletes the fake data. Every line should say PASS. Run it after any change, and before opening to customers.

The manual steps below check what the button cannot: how the pages look and feel.


Accounts are a customer ID (like C-00001) plus a PIN. No email or password.

1. Open the customer site and press **Create an account**. Enter a fake name and phone. Write down the ID and PIN shown (the PIN is shown once).
2. In **My account**, open **My equipment** and add a machine using the brand and model lists. Try "Other / not listed" too.
3. Open **Start a repair**, pick the saved machine, describe a problem and send. You get an order ID and a printable tag.
4. Open the back office, sign in with the staff login. The new order shows in **Orders**. Change its status, send a quote, write a chat message.
5. Back on the customer site, open the repair: status, quote buttons and your message show up. Reply in the chat.
6. Sign out, then sign in again from the home page with the ID and PIN. Try a wrong PIN: five wrong tries lock that ID for 15 minutes.
7. At the back office, **New order** can make a walk-in account (leave the customer ID empty). The PIN shown there is the customer's sign-in PIN. **Customers** has a PIN reset for lost PINs.
8. When done, delete the test customers and orders in the back office or the Supabase table editor.
