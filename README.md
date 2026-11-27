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

Apply the migration in `supabase/migrations/20261127_portal_moderation.sql` with the Supabase SQL Editor or Supabase CLI:

```sh
supabase db push
```

Before administrators can use `admin.html`, add the signed-in administrator's user UUID to `public.admin_users`, or set `app_metadata.role = 'admin'` through Supabase Auth's server-side administration API. Do not create a public administrator registration page.

The migration enables RLS for submitted profiles and products. Artisan submissions are pending by default, and public queries only expose approved profiles.

## Storage

The migration creates the `artisan-work` Storage bucket and owner-folder policies. Uploads are limited to JPEG, PNG and WebP and 5 MB. Public bucket access should be used only for approved work; pending submissions should remain outside public listings.

## Static deployment

Deploy the repository root to a static host such as GitHub Pages or Netlify. Configure the Supabase redirect URL for authentication if email confirmation or redirects are enabled.

## Repository notes

- `heritage-image-audit.csv` records image verification status.
- `karnataka-31-districts_seed.sql` contains the historical-place seed dataset.
- Never place a Supabase service-role key or private credential in frontend files or Git.
