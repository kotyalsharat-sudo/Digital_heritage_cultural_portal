# Heritage Karnataka

A static HTML, CSS and JavaScript portal for Karnataka's heritage places, culture, traditional arts and artisan community.

## Features

- 31-district historical place discovery
- Heritage detail and map views
- Culture, festival, craft and artisan listings
- English and Kannada interface language preference
- Supabase authentication for artisan submissions
- Pending/approved/rejected moderation workflow
- Protected administrator dashboard
- Responsive, accessible layouts

## Local setup

1. Start a local static server from this folder, for example:
   `python -m http.server 5500`
2. Open `http://localhost:5500`.

Do not open the HTML files through `file://`; Supabase authentication and module requests require HTTP.

## Supabase setup

The existing Supabase URL and publishable key are in `supabase-config.js`. Only the publishable key belongs in frontend code.

The live project currently does not expose the artisan, culture or craft tables through its public API. The moderation setup is therefore disabled by default. Do not apply either moderation migration until an authorized operator has reviewed the live schema, existing RLS policies, Storage policies and bucket configuration with privileged access.

After that review, apply the migrations in order:

1. `supabase/migrations/20261127_portal_moderation.sql`
2. `supabase/migrations/20261128_harden_moderation.sql`

The second migration makes the artisan image bucket private, adds durable image paths and resets owner-edited submissions to pending. It assumes the first migration created the moderation tables, helper function and bucket. It has not been applied or tested against the live database.

The hardening migration exposes public artisan cards through an approved-only view without contact details. Contact information remains available only to the profile owner and authorized administrators.

The hardening migration also enables RLS on `heritage_places`, grants public reads only to approved records, and adds admin-only write access through `public.is_portal_admin()`. PostgreSQL policies are permissive by default: before applying it, inspect every existing heritage-place policy and remove or tighten any policy that grants broader public writes or reads than intended. Neither migration has been applied to the live project.

Only after both migrations succeed and RLS/Storage policies are verified should an operator set `window.PORTAL_MODERATION_SCHEMA_READY = true` in `supabase-config.js`. Until then, artisan submissions and moderation queries remain gated and the public heritage directory uses only the existing deployed data.

## Storage

Artisan uploads use the private `artisan-work` bucket. Files are limited to JPEG, PNG and WebP and 5 MB, stored under the authenticated user's folder and referenced by object path rather than an expiring signed URL. Public signed URLs are only generated for approved work. Pending and rejected submissions remain private.

## Administrator provisioning

Before administrators can use `admin.html`, add an authorized user's UUID to `public.admin_users` using a trusted database session, or set `app_metadata.role = 'admin'` through Supabase Auth's server-side administration API. Do not create a public administrator registration page. Frontend checks are only for presentation; RLS and `public.is_portal_admin()` must authorize every administrative operation.

The dashboard uses the `is_portal_admin()` RPC before showing any management interface, then relies on table RLS for all reads and writes. It supports artisan/product review, searchable status filters, and add/edit/approval controls for heritage, culture, and craft records. It intentionally remains unavailable while `PORTAL_MODERATION_SCHEMA_READY` is false.

## Validation status

The latest local browser pass at a 390 px viewport verified the English/Kannada switch and saved language preference across the site pages, 31 district cards with distinct image URLs, Bagalkot's three approved heritage records and a Badami detail page, and six entries each in the culture and craft reference collections. No page or console errors or horizontal overflow appeared in that pass. Application JavaScript syntax checks and `git diff --check` also passed.

Artisan sign-in, profile/product submission, image uploads, admin moderation writes and live RLS/Storage enforcement have not been end-to-end tested. They remain gated because the moderation migrations are not deployed and the live schema/policies have not been reviewed with privileged access.

## Static deployment

Deploy the repository root to a static host such as GitHub Pages or Netlify. Configure the Supabase redirect URL for authentication if email confirmation or redirects are enabled.

## Repository notes

- `heritage-image-audit.csv` records image verification status.
- `karnataka-31-districts_seed.sql` contains the historical-place seed dataset.
- Never place a Supabase service-role key or private credential in frontend files or Git.
