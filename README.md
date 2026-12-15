# CG Trends Men's Wear website

Premium black-and-gold storefront for CG Trends, with WhatsApp ordering and a staff-only collection manager.

## Included
- Responsive customer storefront and category filters
- Your supplied CG Trends logo in `assets/cg-trends-logo.png`
- WhatsApp order links to +91 6364565978
- Supabase email/password staff authentication
- Staff-only add, edit and delete for collection photos/products
- Database and Storage Row Level Security policies in `supabase-schema.sql`

## Important security note
The staff manager is not secure until Supabase is configured and the SQL is applied. Do not publish Supabase service-role keys in this website. Only the public anon key belongs in `app.js`. Staff permissions are enforced by Supabase RLS, not by hiding buttons in the browser.

## Setup
1. Create a project at https://supabase.com/.
2. Open the Supabase SQL Editor and run all of `supabase-schema.sql`.
3. In Supabase Project Settings > API, copy the Project URL and `anon`/publishable key.
4. In `app.js`, replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_KEY`.
5. In Supabase Authentication > Providers, enable Email. Create staff accounts from Authentication > Users. Disable public sign-ups if you do not want anyone creating an account.
6. Copy each approved staff user's UUID from Authentication > Users. Run the final `insert into public.staff_members...` statement in the SQL Editor with that UUID. Only users listed in this table can manage collections.
7. Test staff login, add a test product/photo, then sign out and verify the customer view.
8. Push this folder to a GitHub repository.

## Deploy with GitHub Pages
1. In your GitHub repository, open Settings > Pages.
2. Under Build and deployment, choose **Deploy from a branch**.
3. Select your branch (usually `main`) and folder `/ (root)`, then Save.
4. Wait for GitHub Pages to publish the site. Your site URL appears on the Pages settings screen.

If using a custom domain, configure it in GitHub Pages and update your DNS records with your domain provider.

## Change the shop details
- Phone and WhatsApp country code: `SHOP_PHONE` in `app.js`.
- Store address, delivery wording and phone display: `index.html`.
- Logo: replace `assets/cg-trends-logo.png` with your updated logo, keeping the same filename.

## Notes
- Orders are sent to WhatsApp; this starter does not collect card payments or maintain a customer order database.
- Product prices are optional. Add only verified prices from your shop.
- Keep image uploads under 8 MB. JPG, PNG and WebP are allowed.
