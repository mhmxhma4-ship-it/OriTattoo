# Ori Tattoo — Premium Tattoo Studio

Mobile-first black-luxury tattoo studio website built with Next.js. The first scaffold includes the public landing page, portfolio, booking request UI, and an admin dashboard preview. Supabase-backed authentication, persistent bookings, image uploads, and live availability are the next integration phase.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Import this repository into Vercel and use the default Next.js settings.

## Environment variables (for the Supabase integration phase)

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Never expose a Supabase service-role key in the browser.
