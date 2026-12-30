-- ORI TATTOO — run this whole file in Supabase SQL Editor.
-- After creating the owner's Auth user, add that user's UUID to studio_admins
-- using the final INSERT statement at the bottom.

create table if not exists public.studio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  email text not null check (char_length(email) <= 200),
  phone text,
  service text not null,
  appointment_date date not null,
  appointment_time time not null,
  idea text not null check (char_length(idea) between 1 and 3000),
  reference_image_path text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_date_status_idx
  on public.bookings (appointment_date, status, appointment_time);

create unique index if not exists bookings_active_slot_unique
  on public.bookings (appointment_date, appointment_time)
  where status in ('pending', 'confirmed');

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  style text not null default 'CUSTOM',
  image_url text not null,
  storage_path text,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.blocked_dates (
  date date primary key,
  reason text
);

create table if not exists public.studio_settings (
  id integer primary key default 1 check (id = 1),
  studio_name text not null default 'ORI TATTOO',
  timezone text not null default 'Europe/Athens',
  instagram_url text,
  contact_phone text,
  booking_notice text not null default 'Your booking is pending until the studio confirms it.',
  updated_at timestamptz not null default now()
);

insert into public.studio_settings (id) values (1) on conflict (id) do nothing;

alter table public.studio_admins enable row level security;
alter table public.bookings enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.studio_settings enable row level security;

-- Explicit grants: public visitors can only create bookings and read availability columns.
revoke all on public.bookings from anon, authenticated;
grant select (appointment_date, appointment_time, status)
  on table public.bookings to anon;
grant insert on table public.bookings to anon;
grant select, update, delete on table public.bookings to authenticated;
grant select on public.studio_admins to authenticated;
grant select on public.portfolio_items to anon, authenticated;
grant insert, update, delete on public.portfolio_items to authenticated;
grant select on public.blocked_dates to anon, authenticated;
grant insert, update, delete on public.blocked_dates to authenticated;
grant select on public.studio_settings to anon, authenticated;
grant update on public.studio_settings to authenticated;

create policy "Studio admins can read their own admin record"
  on public.studio_admins for select to authenticated using (user_id = (select auth.uid()));

create policy "Visitors can check occupied time slots"
  on public.bookings for select to anon using (status in ('pending', 'confirmed'));

create policy "Visitors can submit booking requests"
  on public.bookings for insert to anon with check (
    status = 'pending'
    and admin_notes is null
    and customer_name <> ''
    and email <> ''
  );

create policy "Studio admins can read bookings"
  on public.bookings for select to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );

create policy "Studio admins can update bookings"
  on public.bookings for update to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  ) with check (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );

create policy "Studio admins can delete bookings"
  on public.bookings for delete to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );

create policy "Public can view published portfolio"
  on public.portfolio_items for select to anon, authenticated using (
    is_published = true or exists (
      select 1 from public.studio_admins a where a.user_id = (select auth.uid())
    )
  );

create policy "Studio admins can insert portfolio"
  on public.portfolio_items for insert to authenticated with check (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );
create policy "Studio admins can update portfolio"
  on public.portfolio_items for update to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  ) with check (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );
create policy "Studio admins can delete portfolio"
  on public.portfolio_items for delete to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );

create policy "Public can view blocked dates"
  on public.blocked_dates for select to anon, authenticated using (true);

create policy "Studio admins can insert blocked dates"
  on public.blocked_dates for insert to authenticated with check (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );
create policy "Studio admins can update blocked dates"
  on public.blocked_dates for update to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  ) with check (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );
create policy "Studio admins can delete blocked dates"
  on public.blocked_dates for delete to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );

create policy "Public can view studio settings"
  on public.studio_settings for select to anon, authenticated using (true);

create policy "Studio admins can update studio settings"
  on public.studio_settings for update to authenticated using (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  ) with check (
    exists (select 1 from public.studio_admins a where a.user_id = (select auth.uid()))
  );

-- Portfolio images are public; only studio admins may upload, replace or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- Booking references are private. Visitors may upload; only studio admins may view.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('booking-references', 'booking-references', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

create policy "Admins can upload portfolio images"
  on storage.objects for insert to authenticated with check (
    bucket_id = 'portfolio' and exists (
      select 1 from public.studio_admins a where a.user_id = (select auth.uid())
    )
  );

create policy "Admins can update portfolio images"
  on storage.objects for update to authenticated using (
    bucket_id = 'portfolio' and exists (
      select 1 from public.studio_admins a where a.user_id = (select auth.uid())
    )
  ) with check (
    bucket_id = 'portfolio' and exists (
      select 1 from public.studio_admins a where a.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete portfolio images"
  on storage.objects for delete to authenticated using (
    bucket_id = 'portfolio' and exists (
      select 1 from public.studio_admins a where a.user_id = (select auth.uid())
    )
  );

create policy "Visitors can upload booking references"
  on storage.objects for insert to anon with check (bucket_id = 'booking-references');

create policy "Admins can view booking references"
  on storage.objects for select to authenticated using (
    bucket_id = 'booking-references' and exists (
      select 1 from public.studio_admins a where a.user_id = (select auth.uid())
    )
  );

-- IMPORTANT: Run this after creating the owner's account under Authentication > Users.
-- Replace the UUID with the owner's actual Auth user ID, then run:
-- insert into public.studio_admins (user_id) values ('OWNER-AUTH-USER-UUID');
