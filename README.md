# CG Trends – Men's Wear Website

Premium black-and-gold storefront for CG Trends, with the supplied logo, public product collections, WhatsApp ordering, and a staff-only product/photo manager.

## Included
- Responsive home page, collection filters, contact and delivery information.
- WhatsApp order link with product name, category and price pre-filled.
- Staff email/password login using Supabase Auth.
- Staff-only add/remove product and image tools.
- Supabase Row Level Security (RLS) policies.

## Important before publishing
This is a deployable website project, but live collections and protected staff management require your own Supabase project configuration. Do not publish until you complete the setup below. Never place a Supabase `service_role` key in website files.

## 1. Create Supabase backend
1. Create a project at https://supabase.com and keep its URL and anon/public key.
2. Open **SQL Editor**, paste all of `SUPABASE_SETUP.sql`, and run it.
3. In **Project Settings → API**, copy the Project URL and `anon` / publishable key.
4. Open `config.js` and replace the two placeholder values:
   - `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE`
   - `PASTE_YOUR_SUPABASE_ANON_KEY_HERE`
5. In Supabase **Authentication → Users**, create an account for each staff member. Disable public sign-ups in Authentication settings.
6. For each staff account, set its **app_metadata** to `{"role":"staff"}` using a trusted admin method / Supabase dashboard user management. Do not set this in user-editable `user_metadata`. Refresh the staff session after changing the role.
7. Test that a signed-out visitor can view products but cannot add/delete products or upload/delete images.

## 2. WhatsApp number
`config.js` is prefilled with `916364565978` (India country code +91 and the supplied shop number). If the shop number changes, update `WHATSAPP_NUMBER`.

## 3. Preview locally
For a quick preview, open `index.html` in a browser. For best results, run a local static server (for example VS Code Live Server). Supabase must be configured for live products and staff sign-in.

## 4. Publish with GitHub Pages
1. Create a new GitHub repository, for example `cg-trends-website`.
2. Extract the ZIP on your computer.
3. Open the repository on GitHub → **Add file → Upload files**.
4. Open the extracted project folder on your computer. Select **all files and folders inside it** (including `assets`, `index.html`, `styles.css`, `app.js`, `config.js`, and SQL/README files) and drag them into the GitHub upload area. You do not need to upload the outer project folder itself.
5. Commit the upload to the `main` branch.
6. Go to **Settings → Pages**. Under Build and deployment choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
7. Wait for GitHub Pages to publish and open the URL shown there.

### If GitHub's browser uploader is inconvenient
Use GitHub Desktop:
1. Install GitHub Desktop from https://desktop.github.com/
2. Clone your repository to your computer.
3. Copy the extracted project files into that cloned repository folder.
4. Commit to main and click **Push origin**.

## Security notes
- Staff role is checked by Supabase RLS policies on the server, not merely by hiding the dashboard.
- Only staff with `app_metadata.role = staff` can add/remove products or upload/delete images.
- Public visitors can view product photos and product details and order through WhatsApp.
- This starter sends orders to WhatsApp; it does not store customer orders in a website order database or provide customer order tracking.
- For production use, add a custom domain, privacy policy, backup process and test staff access before launch.
