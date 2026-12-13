-- ============================================================================
--  MICH LUXE — esquema de base de datos para Supabase (PostgreSQL)
--  Ejecuta este archivo completo en: Supabase → SQL Editor → New query → Run
-- ============================================================================
--  Notas de seguridad:
--   * La aplicación accede a estas tablas únicamente desde el servidor
--     (rutas API de Next.js) usando la SERVICE ROLE KEY, nunca desde el
--     navegador.
--   * Por eso RLS queda activado y sin políticas públicas: con la llave
--     anon no se puede leer ni escribir. Usa SUPABASE_SERVICE_ROLE_KEY.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------- usuarios -----------------------------------
create table if not exists public.ml_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default '',
  phone text not null default '',
  address text not null default '',
  city text not null default '',
  role text not null default 'customer' check (role in ('admin', 'customer')),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists ml_users_email_idx on public.ml_users (lower(email));

-- ------------------------------- categorías ---------------------------------
create table if not exists public.ml_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  image_url text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ------------------------------- productos ----------------------------------
create table if not exists public.ml_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price numeric(12, 2) not null default 0,
  compare_at_price numeric(12, 2),
  image_url text not null default '',
  images jsonb not null default '[]'::jsonb,
  category_id uuid references public.ml_categories (id) on delete set null,
  stock integer not null default 0,
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists ml_products_category_idx on public.ml_products (category_id);
create index if not exists ml_products_active_idx on public.ml_products (active);

-- -------------------------------- pedidos -----------------------------------
create table if not exists public.ml_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid references public.ml_users (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  address text not null default '',
  city text not null default '',
  notes text not null default '',
  payment_method text not null default '',
  status text not null default 'pendiente'
    check (status in ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado')),
  subtotal numeric(12, 2) not null default 0,
  shipping numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists ml_orders_user_idx on public.ml_orders (user_id);
create index if not exists ml_orders_created_idx on public.ml_orders (created_at desc);

-- ------------------------- ajustes de la tienda ------------------------------
-- Una sola fila (id = 'main') con toda la configuración editable: banner,
-- logo, colores, textos, envío, métodos de pago, mantenimiento.
create table if not exists public.ml_settings (
  id text primary key default 'main',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.ml_settings (id, data)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

-- --------------------------------- RLS --------------------------------------
alter table public.ml_users      enable row level security;
alter table public.ml_categories enable row level security;
alter table public.ml_products   enable row level security;
alter table public.ml_orders     enable row level security;
alter table public.ml_settings   enable row level security;

-- --------------------------------- storage ----------------------------------
-- Bucket público para las imágenes subidas desde el panel (celular o PC).
insert into storage.buckets (id, name, public)
values ('mich-luxe-media', 'mich-luxe-media', true)
on conflict (id) do nothing;
