# ALQEES Customer Confirmation Email Setup (EmailJS, Free)

**Status: LIVE since 2026-12-26.** EmailJS is connected to the
business Gmail **alqees.store@gmail.com** (separate business account,
created by the owner for the store). Config in `js/products.js`:
service `service_zua35f5`, template `template_ag01adp`, public key set
(public key only — the private key is never in the website or chat).
Template variables verified against `orderEmailParams()` in
`js/alqees.js`: `to_email`, `customer_name`, `order_id`,
`items_summary`, `order_total`, `order_status` — exact match.
**Test email is pending at the launch test order**: the Coming Soon
guard is on and the catalog is empty, so no order (and no order email)
can happen yet. Steps below are kept for reference/re-setup.

When a customer places an order and gives an email address at checkout,
ALQEES can automatically send a confirmation email to the customer's
inbox. This is an "order placed" confirmation email only.

This uses **EmailJS** on its free tier. No server and no payment are
needed. Until the three values below are filled in, the website simply
skips sending email and orders work normally.

## Important: publish the updated Firestore rules first

The checkout now saves `customer.email` with the order. The updated
rules in `docs/FIREBASE-RULES.txt` allow this field. Publish those
rules in the Firebase Console **before or together with** the website
package that adds the email field, otherwise new orders will be
rejected by Firestore. The public tracking document never contains the
email address.

## Step 1: Create a free EmailJS account

1. Go to https://www.emailjs.com/ and sign up for the free plan.
2. Confirm your email address if asked.

## Step 2: Connect an email service

1. In the EmailJS dashboard, open **Email Services**.
2. Click **Add New Service** and choose your email provider
   (for example Gmail). A separate business email is recommended.
3. Connect the account and note the **Service ID** shown.

## Step 3: Create the email template

1. Open **Email Templates** and click **Create New Template**.
2. Set **To Email** to `{{to_email}}`.
3. Suggested subject:
   `Your ALQEES order {{order_id}} - {{order_status}}`
4. Suggested message body:

   ```
   Hello {{customer_name}},

   Thank you for shopping with ALQEES.

   Order ID: {{order_id}}
   Status: {{order_status}}
   Items: {{items_summary}}
   Total: {{order_total}} (Cash on Delivery)

   You can track your order on our website with your order ID
   and mobile number.

   ALQEES
   ```

5. Save the template and note the **Template ID**.

Template variables the website sends:

- `{{to_email}}` - customer email address
- `{{customer_name}}` - customer name
- `{{order_id}}` - short order ID, for example AQ-K7M3PX
- `{{order_total}}` - order total, for example Rs. 6,999
- `{{order_status}}` - order status when placed (Pending)
- `{{items_summary}}` - items with size and quantity

## Step 4: Get the public key

1. Open **Account** in the EmailJS dashboard.
2. Copy the **Public Key**.

## Step 5: Paste the three values into the website

Open `js/products.js` and fill in:

```js
emailjs: { publicKey: "YOUR_PUBLIC_KEY", serviceId: "YOUR_SERVICE_ID", templateId: "YOUR_TEMPLATE_ID" },
```

Then replace the file on the website and push as usual. The EmailJS
SDK is loaded lazily only when an email is actually sent, so normal
pages stay light and fast.

## Security note (read before activating)

The three values in `js/products.js` are visible to anyone who views
the website source. That is normal for the EmailJS **public** key, but
because this template sends to `{{to_email}}` (the customer's address),
someone who copies the three values could trigger this template to
other addresses and use up the free monthly quota. They cannot read
your inbox or send arbitrary email content, and orders keep working
even if the quota runs out.

To keep the risk small:

- Connect a **separate business email account**, not your personal
  inbox, as the sending service.
- Never put the EmailJS **private key** (access token) in the website
  or share it in chat. Only the public key belongs in `js/products.js`.
- Check the EmailJS dashboard usage after launch; a sudden spike
  means the values are being abused, and rotating the public key
  stops it.
- It is fine to delay activating email until real products launch.
  Until the three values are filled in, orders work normally and no
  email is sent.

## Free limit note

The EmailJS free plan includes a limited number of emails per month
(check the current limit on their pricing page). That is enough for a
small starting store. If the limit is reached, orders still work; only
the confirmation email is skipped.

## Test steps

1. Publish the updated Firestore rules.
2. Fill in the three EmailJS values and push the website.
3. Place a test order with your own email address at checkout.
4. Check your inbox (and spam folder) for the confirmation email.
5. Delete the test order afterwards.

If no email arrives, check the browser console for a warning and
verify the three values in `js/products.js` match the EmailJS
dashboard exactly. Email failure never blocks an order or an admin
status change.
