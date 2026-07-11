import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Get env values
const envUrl = (import.meta as any).env.VITE_SUPABASE_URL || '';
const envKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

// We can support custom credentials entered in the UI, stored in sessionStorage to respect "no localstorage" rules.
// This is extremely helpful for users who haven't set their .env secrets yet!
const sessionUrlKey = 'sinthiya_supabase_url';
const sessionKeyKey = 'sinthiya_supabase_key';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseCredentials() {
  const url = envUrl || sessionStorage.getItem(sessionUrlKey) || '';
  const key = envKey || sessionStorage.getItem(sessionKeyKey) || '';
  return { url, key, isEnv: !!(envUrl && envKey) };
}

export function saveSessionCredentials(url: string, key: string) {
  sessionStorage.setItem(sessionUrlKey, url);
  sessionStorage.setItem(sessionKeyKey, key);
  cachedClient = null; // reset client
}

export function clearSessionCredentials() {
  sessionStorage.removeItem(sessionUrlKey);
  sessionStorage.removeItem(sessionKeyKey);
  cachedClient = null;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const { url, key } = getSupabaseCredentials();
  if (!url || !key) return null;

  try {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: false, // do not use local storage
      }
    });
    return cachedClient;
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    return null;
  }
}

// SQL Schema code for copying
export const SUPABASE_SQL_SCHEMA = `-- Sinthiya Mobile Shop Database Schema Setup
-- Paste this script into your Supabase SQL Editor and run it!

-- 1. Create categories table
create table if not exists categories (
  id uuid default gen_random_uuid() primary key,
  name text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Create products table
create table if not exists products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  sku text unique not null,
  brand text not null,
  category_id uuid references categories(id) on delete set null,
  ram text default '-',
  rom text default '-',
  screen_size text default '-',
  color text default '-',
  purchase_price numeric(12,2) default 0.00 not null,
  sale_price numeric(12,2) default 0.00 not null,
  stock integer default 0 not null,
  status text default 'In Stock'::text not null,
  low_stock_threshold integer default 10 not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Create suppliers table
create table if not exists suppliers (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  phone text,
  email text,
  company text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Create customers table
create table if not exists customers (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  phone text,
  email text,
  address text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Create purchases table
create table if not exists purchases (
  id uuid default gen_random_uuid() primary key,
  invoice_no text unique not null,
  supplier_id uuid references suppliers(id) on delete restrict,
  purchase_date date default current_date not null,
  payment_method text not null,
  status text not null,
  notes text,
  total_amount numeric(12,2) default 0.00 not null,
  paid_amount numeric(12,2) default 0.00 not null,
  due_amount numeric(12,2) default 0.00 not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Create purchase_items table
create table if not exists purchase_items (
  id uuid default gen_random_uuid() primary key,
  purchase_id uuid references purchases(id) on delete cascade not null,
  product_id uuid references products(id) on delete restrict not null,
  qty integer not null,
  purchase_price numeric(12,2) not null,
  sale_price numeric(12,2) not null,
  total numeric(12,2) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. Create sales table
create table if not exists sales (
  id uuid default gen_random_uuid() primary key,
  invoice_no text unique not null,
  customer_id uuid references customers(id) on delete restrict,
  sale_date date default current_date not null,
  payment_method text not null,
  status text not null,
  notes text,
  total_amount numeric(12,2) default 0.00 not null,
  paid_amount numeric(12,2) default 0.00 not null,
  due_amount numeric(12,2) default 0.00 not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. Create sale_items table
create table if not exists sale_items (
  id uuid default gen_random_uuid() primary key,
  sale_id uuid references sales(id) on delete cascade not null,
  product_id uuid references products(id) on delete restrict not null,
  qty integer not null,
  sale_price numeric(12,2) not null,
  total numeric(12,2) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. Create expenses table
create table if not exists expenses (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  category text not null,
  amount numeric(12,2) default 0.00 not null,
  date date default current_date not null,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 10. Create income table
create table if not exists income (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  category text not null,
  amount numeric(12,2) default 0.00 not null,
  date date default current_date not null,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 11. Create shop_info table
create table if not exists shop_info (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  phone text,
  email text,
  address text,
  owner_name text,
  website text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) optionally, or bypass if not needed yet.
-- For simple setup we can disable RLS or write public policies:
alter table categories enable row level security;
alter table products enable row level security;
alter table suppliers enable row level security;
alter table customers enable row level security;
alter table purchases enable row level security;
alter table purchase_items enable row level security;
alter table sales enable row level security;
alter table sale_items enable row level security;
alter table expenses enable row level security;
alter table income enable row level security;
alter table shop_info enable row level security;

create policy "Allow all public reads" on categories for select using (true);
create policy "Allow all public writes" on categories for all using (true);

create policy "Allow all public reads" on products for select using (true);
create policy "Allow all public writes" on products for all using (true);

create policy "Allow all public reads" on suppliers for select using (true);
create policy "Allow all public writes" on suppliers for all using (true);

create policy "Allow all public reads" on customers for select using (true);
create policy "Allow all public writes" on customers for all using (true);

create policy "Allow all public reads" on purchases for select using (true);
create policy "Allow all public writes" on purchases for all using (true);

create policy "Allow all public reads" on purchase_items for select using (true);
create policy "Allow all public writes" on purchase_items for all using (true);

create policy "Allow all public reads" on sales for select using (true);
create policy "Allow all public writes" on sales for all using (true);

create policy "Allow all public reads" on sale_items for select using (true);
create policy "Allow all public writes" on sale_items for all using (true);

create policy "Allow all public reads" on expenses for select using (true);
create policy "Allow all public writes" on expenses for all using (true);

create policy "Allow all public reads" on income for select using (true);
create policy "Allow all public writes" on income for all using (true);

create policy "Allow all public reads" on shop_info for select using (true);
create policy "Allow all public writes" on shop_info for all using (true);
`;
