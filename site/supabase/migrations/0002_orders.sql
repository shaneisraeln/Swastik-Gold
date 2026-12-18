-- Swastik Gold orders (Razorpay). Run once in the Supabase SQL editor, after 0001_catalog.sql.
--
-- Orders are written only by the website's server (service role key) after it has re-priced the bag.
-- Admins can read them and update packing/shipping details. Customers cannot read or write this table.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,                       -- shown to the customer, e.g. SG-482913
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'refunded')),
  fulfilment text not null default 'new'
    check (fulfilment in ('new', 'packed', 'shipped', 'delivered', 'cancelled', 'returned')),
  customer_name text not null,
  email text not null,
  phone text not null,
  address jsonb not null,                            -- {"line1","line2","city","state","pincode"}
  delivery text not null check (delivery in ('standard', 'express')),
  subtotal integer not null check (subtotal >= 0),   -- whole rupees
  shipping integer not null check (shipping >= 0),
  total integer not null check (total > 0),
  razorpay_order_id text unique,
  razorpay_payment_id text,
  payment_method text,                               -- upi, card, netbanking, wallet…
  courier text not null default '',
  tracking text not null default '',
  note text not null default '',                     -- private note for the shop
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  name text not null,
  variant text,
  price integer not null check (price >= 0),         -- price per piece when ordered
  quantity integer not null check (quantity between 1 and 10),
  image text                                         -- main photo when ordered
);

create index if not exists order_items_order_idx on public.order_items (order_id);

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- ───────────────────────── Row level security ─────────────────────────
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders" on public.orders for select using (public.is_admin());

drop policy if exists "admins update orders" on public.orders;
create policy "admins update orders" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins read order items" on public.order_items;
create policy "admins read order items" on public.order_items for select using (public.is_admin());

-- ───────────────────────── Payment confirmation ─────────────────────────
-- Called by the server once Razorpay has confirmed a payment (checkout callback or webhook, whichever
-- arrives first). Safe to call twice: only a pending order changes. Reduces stock of sized pieces.
create or replace function public.mark_order_paid(
  p_razorpay_order_id text,
  p_payment_id text,
  p_method text,
  p_amount_paise bigint
)
returns setof public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
  it record;
begin
  select * into o from public.orders where razorpay_order_id = p_razorpay_order_id for update;
  if not found then
    return;
  end if;

  if o.payment_status = 'pending' then
    if p_amount_paise <> o.total::bigint * 100 then
      raise exception 'Paid amount % does not match order total % for %', p_amount_paise, o.total * 100, o.number;
    end if;

    update public.orders
      set payment_status = 'paid', paid_at = now(), razorpay_payment_id = p_payment_id, payment_method = p_method
      where id = o.id
      returning * into o;

    for it in
      select product_id, variant, quantity from public.order_items
      where order_id = o.id and product_id is not null and variant is not null
    loop
      update public.products p
        set variants = (
          select coalesce(jsonb_agg(
            case when e.v->>'label' = it.variant
              then jsonb_set(e.v, '{stock}', to_jsonb(greatest(0, coalesce((e.v->>'stock')::int, 0) - it.quantity)))
              else e.v end
            order by e.ord), '[]'::jsonb)
          from jsonb_array_elements(p.variants) with ordinality as e(v, ord)
        )
        where p.id = it.product_id;
    end loop;
  end if;

  return next o;
end;
$$;

revoke all on function public.mark_order_paid(text, text, text, bigint) from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, text, text, bigint) to service_role;
