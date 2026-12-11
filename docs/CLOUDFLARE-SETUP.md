# ALQEES on Cloudflare Pages

ALQEES can run on two hosts at the same time from the same GitHub repo:

- **Primary:** https://alqees.pages.dev/ (Cloudflare Pages, root domain)
- **Backup:** https://sajjad-abbasi.github.io/Alqees/ (GitHub Pages, subpath)

The website code already works on both. The 404 page detects the host
automatically, and all other pages use relative links. The sitemap,
robots.txt, and social preview (Open Graph) URLs point to
`alqees.pages.dev` as the primary address.

## Step 1: Create a free Cloudflare account

1. Go to https://dash.cloudflare.com/sign-up
2. Sign up with your email and a password you create yourself.
   Never share this password with anyone.
3. The free plan is enough. No payment card is needed for Pages.

## Step 2: Connect the GitHub repo

1. In the Cloudflare dashboard, open **Workers & Pages**.
2. Click **Create**, choose the **Pages** tab, then **Connect to Git**.
3. Authorize Cloudflare to access GitHub. Give access to only the
   `Sajjad-Abbasi/Alqees` repository if asked.
4. Select the repository `Sajjad-Abbasi/Alqees`.
5. Use these settings:
   - **Project name:** `alqees` (this becomes `alqees.pages.dev`)
   - **Production branch:** `main`
   - **Framework preset:** None
   - **Build command:** leave empty
   - **Build output directory:** `/`
6. Click **Save and Deploy**.

If the name `alqees` is already taken, Cloudflare will suggest a
similar name, for example `alqees-store.pages.dev`. Tell the developer
the final address so the sitemap and preview URLs can be updated.

## Step 3: Automatic deploys

After setup, every `git push` to the `main` branch automatically
updates both Cloudflare Pages and GitHub Pages. No extra step is
needed. Deploys usually finish within a minute or two.

## Step 4: Allow the new domain in Firebase (important)

Sign-in will not work on the new address until Firebase allows it:

1. Open the Firebase Console for project `alqees-store`.
2. Go to **Authentication**, then **Settings**, then
   **Authorized domains**.
3. Click **Add domain** and add `alqees.pages.dev`.
4. Later, if a custom domain is added (for example `alqees.pk`),
   add that domain here as well.

Keep the existing `sajjad-abbasi.github.io` domain in the list so
the backup site keeps working.

## Step 5: Check the live site

1. Open https://alqees.pages.dev/
2. Check Home, Winter, Summer, a product page, and the cart.
3. Check Sign In opens and the account button works.
4. Open a wrong address, for example
   https://alqees.pages.dev/this-page-does-not-exist
   and confirm the styled "Page Not Found" page appears with working
   links.
5. Also open the backup https://sajjad-abbasi.github.io/Alqees/
   and confirm it still works.

## Custom domain later (optional, paid)

When the business is ready, a custom domain such as `alqees.pk` can
be connected:

1. Buy the domain from PKNIC directly (check availability and price
   again before paying).
2. In Cloudflare, open the Pages project, then **Custom domains**,
   then **Set up a custom domain**, and enter the domain.
3. Follow Cloudflare's DNS instructions. SSL is automatic and free.
4. Add the custom domain in Firebase Authorized domains (Step 4).
5. Update the sitemap, robots.txt, and Open Graph URLs to the custom
   domain.

Until then, `alqees.pages.dev` is free and ready to share.
