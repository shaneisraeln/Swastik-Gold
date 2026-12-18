-- Swastik Gold visitor analytics. Run once in the Supabase SQL editor, after 0002_orders.sql.
--
-- The shop records anonymous steps (pages, products viewed, bag, checkout, purchase) against a random
-- visitor id kept in the customer's browser. Only the website's server writes here; only admins read.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor_id text not null,
  session_id text not null,
  type text not null,
  path text,
  product_id uuid,
  data jsonb not null default '{}',
  referrer text,          -- external site the visit came from (first event of a visit)
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device text,            -- mobile, tablet, desktop
  country text,
  city text
);

create index if not exists analytics_events_created_idx on public.analytics_events (created_at desc);
create index if not exists analytics_events_session_idx on public.analytics_events (session_id, created_at);
create index if not exists analytics_events_visitor_idx on public.analytics_events (visitor_id, created_at);
create index if not exists analytics_events_product_idx on public.analytics_events (product_id, created_at) where product_id is not null;

alter table public.analytics_events enable row level security;

drop policy if exists "admins read analytics" on public.analytics_events;
create policy "admins read analytics" on public.analytics_events for select using (public.is_admin());

-- Link orders to the visit they came from, so an abandoned checkout shows who it was.
alter table public.orders add column if not exists visitor_id text;
alter table public.orders add column if not exists session_id text;
create index if not exists orders_session_idx on public.orders (session_id);

-- ───────────────────────── Reports (admins only; row level security applies) ─────────────────────────

-- One row per visit (session) in the period, with what happened in it.
create or replace function public.analytics_sessions(p_from timestamptz, p_to timestamptz)
returns table (
  session_id text,
  visitor_id text,
  started_at timestamptz,
  ended_at timestamptz,
  events integer,
  pages integer,
  products_viewed integer,
  added integer,
  checkout boolean,
  bought boolean,
  landing text,
  referrer text,
  utm_source text,
  device text,
  city text,
  country text,
  order_id uuid,
  order_number text,
  customer_name text,
  phone text,
  order_total integer,
  order_paid boolean,
  visit_number integer
)
language sql
stable
security invoker
set search_path = public
as $$
  with s as (
    select
      e.session_id,
      min(e.visitor_id) as visitor_id,
      min(e.created_at) as started_at,
      max(e.created_at) as ended_at,
      count(*)::int as events,
      count(*) filter (where e.type = 'page_view')::int as pages,
      count(distinct e.product_id) filter (where e.type = 'product_view')::int as products_viewed,
      count(*) filter (where e.type = 'add_to_cart')::int as added,
      bool_or(e.type = 'checkout_start') as checkout,
      bool_or(e.type = 'purchase') as purchased,
      (array_agg(e.path order by e.created_at) filter (where e.type = 'page_view'))[1] as landing,
      (array_agg(e.referrer order by e.created_at) filter (where e.referrer is not null))[1] as referrer,
      (array_agg(e.utm_source order by e.created_at) filter (where e.utm_source is not null))[1] as utm_source,
      (array_agg(e.device order by e.created_at) filter (where e.device is not null))[1] as device,
      (array_agg(e.city order by e.created_at) filter (where e.city is not null))[1] as city,
      (array_agg(e.country order by e.created_at) filter (where e.country is not null))[1] as country
    from analytics_events e
    where e.created_at >= p_from and e.created_at < p_to
    group by e.session_id
  )
  select
    s.session_id, s.visitor_id, s.started_at, s.ended_at, s.events, s.pages, s.products_viewed, s.added,
    s.checkout or o.id is not null,
    s.purchased or coalesce(o.payment_status <> 'pending', false),
    s.landing, s.referrer, s.utm_source, s.device, s.city, s.country,
    o.id, o.number, o.customer_name, o.phone, o.total, coalesce(o.payment_status <> 'pending', false),
    (select count(distinct e2.session_id)::int from analytics_events e2
      where e2.visitor_id = s.visitor_id and e2.created_at <= s.started_at)
  from s
  left join lateral (
    select id, number, customer_name, phone, total, payment_status from orders
    where orders.session_id = s.session_id
    order by (payment_status <> 'pending') desc, created_at desc
    limit 1
  ) o on true
  order by s.started_at desc;
$$;

-- Per product: views, visits that viewed it, adds to bag, pieces sold (paid orders) in the period.
create or replace function public.analytics_products(p_from timestamptz, p_to timestamptz)
returns table (product_id uuid, views integer, visits integer, added integer, sold integer)
language sql
stable
security invoker
set search_path = public
as $$
  with ev as (
    select e.product_id,
      count(*) filter (where e.type = 'product_view')::int as views,
      count(distinct e.session_id) filter (where e.type = 'product_view')::int as visits,
      coalesce(sum(coalesce((e.data->>'quantity')::int, 1)) filter (where e.type = 'add_to_cart'), 0)::int as added
    from analytics_events e
    where e.product_id is not null and e.created_at >= p_from and e.created_at < p_to
    group by e.product_id
  ),
  sold as (
    select i.product_id, sum(i.quantity)::int as sold
    from order_items i join orders o on o.id = i.order_id
    where o.payment_status <> 'pending' and o.paid_at >= p_from and o.paid_at < p_to and i.product_id is not null
    group by i.product_id
  )
  select coalesce(ev.product_id, sold.product_id), coalesce(ev.views, 0), coalesce(ev.visits, 0),
         coalesce(ev.added, 0), coalesce(sold.sold, 0)
  from ev full join sold on sold.product_id = ev.product_id;
$$;

revoke all on function public.analytics_sessions(timestamptz, timestamptz) from public, anon;
revoke all on function public.analytics_products(timestamptz, timestamptz) from public, anon;
grant execute on function public.analytics_sessions(timestamptz, timestamptz) to authenticated;
grant execute on function public.analytics_products(timestamptz, timestamptz) to authenticated;
