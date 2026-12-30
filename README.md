# Ori Tattoo — Premium Tattoo Studio

Mobile-first black-luxury tattoo studio website built with Next.js 15 and Supabase.

## Included

- Public studio landing page and portfolio
- Real booking request API and live slot availability
- Supabase Auth sign-in for the studio owner
- Admin dashboard for booking status, portfolio uploads, blocked dates and studio settings
- Row Level Security policies for customer and admin data
- Supabase Storage buckets for portfolio images and private booking references

The display name **ORI TATTOO** is provisional. Change it in the public site and the `studio_settings` table when the studio name is confirmed.

## Supabase setup

1. Create a separate Supabase project for OriTattoo. Do not reuse another app's database.
2. Open the new project's SQL Editor and run the complete contents of `supabase/setup.sql`.
3. In Authentication > Users, create the owner's login account.
4. Copy the owner's Auth user UUID. Run this in SQL Editor, replacing the placeholder:
   ```sql
   insert into public.studio_admins (user_id)
   values ('OWNER-AUTH-USER-UUID');
   ```
5. Copy the Project URL and publishable key from the project's Connect panel.

## Railway variables

Add these variables to the OriTattoo service in Railway:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Never put a Supabase secret/service-role key in a `NEXT_PUBLIC_` variable or in browser code.

## Deploy on Railway

Connect this GitHub repository to a Railway service. The build command is `npm run build`; the start command is `npm run start`. Railway provides the `PORT` environment variable.

## Run locally

```bash
npm install
npm run dev
```

## Before public launch

- Replace the sample tattoo photographs with the artist's own work.
- Confirm the studio name, contact details, Instagram URL, timezone and working hours.
- Set the owner's account in `studio_admins`.
- Add the two Supabase variables to Railway and verify a test booking end-to-end.
