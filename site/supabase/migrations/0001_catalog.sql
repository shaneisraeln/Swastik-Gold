-- Swastik Gold catalogue schema, security and photo storage.
-- Run once in the Supabase SQL editor (or with `supabase db push`).

create extension if not exists pgcrypto;

-- ───────────────────────── Admins ─────────────────────────
-- A user may change the catalogue only if their auth user id is listed here.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admins read own row" on public.admins;
create policy "admins read own row" on public.admins
  for select using (user_id = auth.uid());

-- ───────────────────────── Categories ─────────────────────────
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  intro text not null default '',
  catalogue_intro text not null default '',
  sort_order integer not null default 0,
  -- Images are {"src": string|null, "alt": string}
  banner jsonb not null default '{"src": null, "alt": ""}',
  home_mobile jsonb not null default '{"src": null, "alt": ""}',
  home_desktop jsonb not null default '{"src": null, "alt": ""}',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Products ─────────────────────────
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  price integer not null check (price >= 0), -- whole rupees
  story text not null default '',
  description text not null default '',
  material text not null default '',
  details jsonb not null default '{"size": "", "weight": "", "care": ""}',
  variant_label text,
  variants jsonb not null default '[]',     -- [{"label": "2.4", "stock": 6}]
  images jsonb not null default '[]',       -- [{"src": "...", "alt": "..."}], first is the main photo
  feature_image jsonb,                      -- optional 3:2 crop for featured catalogue entries
  in_stock boolean not null default true,
  featured boolean not null default false,
  published boolean not null default true,
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, slug)
);

create index if not exists products_category_idx on public.products (category_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists categories_touch on public.categories;
create trigger categories_touch before update on public.categories
  for each row execute function public.touch_updated_at();

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ───────────────────────── Row level security ─────────────────────────
alter table public.categories enable row level security;
alter table public.products enable row level security;

drop policy if exists "public reads published categories" on public.categories;
create policy "public reads published categories" on public.categories
  for select using (published or public.is_admin());

drop policy if exists "admins write categories" on public.categories;
create policy "admins write categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public reads published products" on public.products;
create policy "public reads published products" on public.products
  for select using (
    (published and exists (select 1 from public.categories c where c.id = category_id and c.published))
    or public.is_admin()
  );

drop policy if exists "admins write products" on public.products;
create policy "admins write products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Photo storage ─────────────────────────
-- Public bucket: anyone can view photos; only admins can upload, replace or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog', 'catalog', true, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins upload catalog photos" on storage.objects;
create policy "admins upload catalog photos" on storage.objects
  for insert with check (bucket_id = 'catalog' and public.is_admin());

drop policy if exists "admins update catalog photos" on storage.objects;
create policy "admins update catalog photos" on storage.objects
  for update using (bucket_id = 'catalog' and public.is_admin());

drop policy if exists "admins delete catalog photos" on storage.objects;
create policy "admins delete catalog photos" on storage.objects
  for delete using (bucket_id = 'catalog' and public.is_admin());
