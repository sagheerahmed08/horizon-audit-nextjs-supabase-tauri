-- ============================================================================
-- SUPABASE DATABASE SCHEMA - ERROR-FREE EXECUTION ORDER
-- ============================================================================
-- Order: Extensions → Functions → Tables → Indexes → Triggers → RLS → Policies → Storage
-- ============================================================================

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================
create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- ============================================================================
-- 2. UTILITY FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Function to verify password
create or replace function public.verify_password(input_password text, stored_hash text)
returns boolean as $$
begin
  return crypt(input_password, stored_hash) = stored_hash;
end;
$$ language plpgsql;

-- ============================================================================
-- 3. CORE TABLES
-- ============================================================================

-- Users table
create table if not exists public.users (
  id bigint generated always as identity primary key,
  username text not null unique,
  password_hash text not null,
  full_name text,
  role text not null check (role in ('founder','staff','cashier','intern')) default 'staff',
  is_active boolean not null default true,
  is_logged_in boolean not null default false,
  last_seen timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Settings table
create table if not exists public.settings (
  id bigint generated always as identity primary key,
  user_id bigint references public.users(id) on delete cascade,
  org_name text default 'Kathir Associates',
  address text default '',
  email text default 'Kathirassociates@gmail.com',
  phone text default '+91 ',
  timezone text default 'Asia/Kolkata',
  business_types text[] not null default array['Retail and wholesale','Liquor store','Petrol bunk','Contractor','Hotel and room'],
  quotation_items text[] not null default array['GST Fees','Income Tax Fee','TDS Return Fees','Projection Fees','Audit Fees','Other Fees'],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

-- User tab permissions table
create table if not exists public.user_tab_permissions (
  id bigint generated always as identity primary key,
  user_id bigint references public.users(id) on delete cascade not null,
  tab_key text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, tab_key)
);

-- Clients table
create table if not exists public.clients (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  phone text not null,
  alt_phone text default '' not null,
  address text not null,
  gst_number text not null,
  pan_number text not null,
  aadhar_number text not null,
  filing_type text not null default 'Monthly' check (filing_type in ('Monthly','Quarterly','VAT','Composition')),
  business_type text not null default 'Retail and wholesale',
  bank_name text default '' not null,
  mail_id text default '' not null,
  mail_password text default '' not null,
  user_id text default '' not null,
  user_password text default '' not null,
  managed_by text default '' not null,
  status text not null check (status in ('active','inactive')),
  join_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tasks table
create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text default '' not null,
  status text not null check (status in ('pending','in-progress','completed')),
  priority text not null check (priority in ('low','medium','high')),
  due_date date not null,
  assignee text not null,
  assignee_username text references public.users(username) on delete set null,
  client_id bigint references public.clients(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Meetings table
create table if not exists public.meetings (
  id bigint generated always as identity primary key,
  title text not null,
  description text default '' not null,
  date date not null,
  time text not null,
  location text not null,
  attendees text[] not null default '{}',
  status text not null check (status in ('scheduled','completed','cancelled')),
  client_name text,
  owner_username text references public.users(username) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- GST Tasks table
create table if not exists public.gst_tasks (
  id bigint generated always as identity primary key,
  client_id bigint references public.clients(id) on delete cascade not null,
  filing_type text not null check (filing_type in ('monthly','quarterly','vat','composition')),
  year integer not null check (year between 2020 and 2099),
  period_month integer,
  period_quarter integer,
  bill_received timestamptz,
  bill_received_nil boolean not null default false,
  bill_entered timestamptz,
  bill_entered_nil boolean not null default false,
  submitted text check (submitted in ('submitted','challan')),
  submitted_updated_at timestamptz,
  gst3b text check (gst3b in ('filed','not filed','submitted','nil return filed')),
  gst3b_updated_at timestamptz,
  gstr1 text check (gstr1 in ('submitted','not filed','nil return filed')),
  gstr1_updated_at timestamptz,
  gst_fee_paid text check (gst_fee_paid in ('paid','not_paid')),
  gst_fee_paid_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gst_tasks_period_valid check (
    ((filing_type in ('monthly','vat')) and period_month between 1 and 12 and period_quarter is null)
    or
    ((filing_type in ('quarterly','composition')) and period_quarter between 1 and 4 and period_month is null)
  )
);

-- Quotations table
create table if not exists public.quotations (
  id bigint generated always as identity primary key,
  number text not null unique,
  client text not null,
  client_id bigint references public.clients(id) on delete set null,
  service text not null,
  amount numeric not null,
  notes text default '' not null,
  created_by text default '' not null,
  status text not null check (status in ('draft','sent','accepted','rejected')),
  created_date date not null,
  expiry_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Invoices table
create table if not exists public.invoices (
  id bigint generated always as identity primary key,
  number text not null unique,
  client text not null,
  client_id bigint references public.clients(id) on delete set null,
  amount numeric not null,
  status text not null check (status in ('draft','sent','paid','overdue')),
  issue_date date not null,
  mode_of_payment text not null default 'Cash',
  created_by text default '' not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Quotation items table
create table if not exists public.quotation_items (
  id bigint generated always as identity primary key,
  quotation_id bigint references public.quotations(id) on delete cascade not null,
  description text not null,
  amount numeric not null,
  created_at timestamptz not null default now()
);

-- Invoice items table
create table if not exists public.invoice_items (
  id bigint generated always as identity primary key,
  invoice_id bigint references public.invoices(id) on delete cascade not null,
  description text not null,
  quantity numeric not null,
  unit_price numeric not null,
  amount numeric not null,
  created_at timestamptz not null default now()
);

-- SOPs table
create table if not exists public.sops (
  id bigint generated always as identity primary key,
  title text not null,
  category text check (category in ('auditing','operations','compliance','documentation','training','quality assurance')) default 'auditing',
  status text check (status in ('draft','active','achieved','archived')) default 'draft',
  summary text,
  version text not null default 'v1.0',
  download_version text,
  last_updated timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- SOP files table
create table if not exists public.sop_files (
  id bigint generated always as identity primary key,
  sop_id bigint references public.sops(id) on delete cascade not null,
  file_name text not null,
  file_url text not null,
  file_path text,
  version text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- Income Tax Clients table
create table if not exists public.income_tax_clients (
  id bigint generated always as identity primary key,
  file_number text not null unique,
  name text not null,
  address text not null,
  pan text not null,
  father_name text not null check (length(father_name) <= 25),
  dob date not null,
  ph_no text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Income Tax Client Years table
create table if not exists public.income_tax_client_years (
  id bigint generated always as identity primary key,
  client_id bigint references public.income_tax_clients(id) on delete cascade not null,
  year text not null,
  last_file timestamptz,
  fees integer,
  payment_status text not null check (payment_status in ('paid', 'not_paid')) default 'not_paid',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(client_id, year)
);

-- ============================================================================
-- 4. INDEXES
-- ============================================================================

-- GST Tasks indexes
create unique index if not exists gst_tasks_unique_month
  on public.gst_tasks (client_id, filing_type, year, period_month)
  where period_month is not null and period_quarter is null;

create unique index if not exists gst_tasks_unique_quarter
  on public.gst_tasks (client_id, filing_type, year, period_quarter)
  where period_quarter is not null and period_month is null;

-- SOP indexes
create index if not exists idx_sops_status on public.sops(status);
create index if not exists idx_sops_category on public.sops(category);
create index if not exists idx_sops_last_updated on public.sops(last_updated desc);
create index if not exists idx_sop_files_sop_id on public.sop_files(sop_id);
create index if not exists idx_sop_files_version on public.sop_files(version);

-- Users indexes
create index if not exists idx_users_username on public.users(username);
create index if not exists idx_users_role on public.users(role);
create index if not exists idx_users_is_active on public.users(is_active);
create index if not exists idx_users_is_logged_in on public.users(is_logged_in);

-- Settings indexes
create index if not exists idx_settings_user_id on public.settings(user_id);

-- User tab permissions indexes
create index if not exists idx_user_tab_permissions_user_id on public.user_tab_permissions(user_id);
create index if not exists idx_user_tab_permissions_tab_key on public.user_tab_permissions(tab_key);
create index if not exists idx_user_tab_permissions_enabled on public.user_tab_permissions(enabled);

-- Clients indexes
create index if not exists idx_clients_status on public.clients(status);
create index if not exists idx_clients_name on public.clients(name);
create index if not exists idx_clients_gst_number on public.clients(gst_number);
create index if not exists idx_clients_pan_number on public.clients(pan_number);
create index if not exists idx_clients_business_type on public.clients(business_type);
create index if not exists idx_clients_filing_type on public.clients(filing_type);
create index if not exists idx_clients_join_date on public.clients(join_date desc);

-- Tasks indexes
create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_tasks_priority on public.tasks(priority);
create index if not exists idx_tasks_due_date on public.tasks(due_date);
create index if not exists idx_tasks_client_id on public.tasks(client_id);
create index if not exists idx_tasks_assignee_username on public.tasks(assignee_username);
create index if not exists idx_tasks_created_at on public.tasks(created_at desc);

-- Meetings indexes
create index if not exists idx_meetings_status on public.meetings(status);
create index if not exists idx_meetings_date on public.meetings(date);
create index if not exists idx_meetings_owner_username on public.meetings(owner_username);
create index if not exists idx_meetings_client_name on public.meetings(client_name);
create index if not exists idx_meetings_created_at on public.meetings(created_at desc);

-- GST Tasks indexes (additional to unique indexes)
create index if not exists idx_gst_tasks_client_id on public.gst_tasks(client_id);
create index if not exists idx_gst_tasks_year on public.gst_tasks(year);
create index if not exists idx_gst_tasks_filing_type on public.gst_tasks(filing_type);
create index if not exists idx_gst_tasks_created_at on public.gst_tasks(created_at desc);

-- Quotations indexes
create index if not exists idx_quotations_status on public.quotations(status);
create index if not exists idx_quotations_client on public.quotations(client);
create index if not exists idx_quotations_client_id on public.quotations(client_id);
create index if not exists idx_quotations_created_date on public.quotations(created_date desc);
create index if not exists idx_quotations_expiry_date on public.quotations(expiry_date);
create index if not exists idx_quotations_created_by on public.quotations(created_by);
create index if not exists idx_quotations_created_at on public.quotations(created_at desc);

-- Quotation items indexes
create index if not exists idx_quotation_items_quotation_id on public.quotation_items(quotation_id);

-- Invoices indexes
create index if not exists idx_invoices_status on public.invoices(status);
create index if not exists idx_invoices_client on public.invoices(client);
create index if not exists idx_invoices_client_id on public.invoices(client_id);
create index if not exists idx_invoices_issue_date on public.invoices(issue_date desc);
create index if not exists idx_invoices_mode_of_payment on public.invoices(mode_of_payment);
create index if not exists idx_invoices_created_by on public.invoices(created_by);
create index if not exists idx_invoices_created_at on public.invoices(created_at desc);

-- Invoice items indexes
create index if not exists idx_invoice_items_invoice_id on public.invoice_items(invoice_id);

-- Income Tax Clients indexes
create index if not exists idx_income_tax_clients_file_number on public.income_tax_clients(file_number);
create index if not exists idx_income_tax_clients_pan on public.income_tax_clients(pan);
create index if not exists idx_income_tax_clients_name on public.income_tax_clients(name);

-- Income Tax Client Years indexes
create index if not exists idx_income_tax_client_years_client_id on public.income_tax_client_years(client_id);
create index if not exists idx_income_tax_client_years_year on public.income_tax_client_years(year);
create index if not exists idx_income_tax_client_years_payment_status on public.income_tax_client_years(payment_status);

-- ============================================================================
-- 5. TRIGGERS
-- ============================================================================

-- User tab permissions initialization function
create or replace function public.init_user_tab_permissions()
returns trigger
language plpgsql
as $$
declare
  tab text;
  all_tabs text[] := array['dashboard','tasks','meetings','quotations','invoices','sop','clients','income-tax','users','settings'];
  allowed_tabs text[];
begin
  if new.role = 'founder' then
    allowed_tabs := all_tabs;
  elsif new.role = 'cashier' then
    allowed_tabs := array['dashboard','tasks','meetings','quotations','invoices','sop','clients','income-tax','settings'];
  elsif new.role = 'staff' then
    allowed_tabs := array['dashboard','tasks','meetings','clients','income-tax','sop','settings'];
  else
    allowed_tabs := array['dashboard','tasks','meetings','clients','income-tax','sop','settings'];
  end if;

  foreach tab in array all_tabs loop
    insert into public.user_tab_permissions (user_id, tab_key, enabled)
    values (new.id, tab, tab = any(allowed_tabs))
    on conflict (user_id, tab_key) do nothing;
  end loop;

  return new;
end;
$$;

-- Create triggers
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'init_user_tab_permissions_trigger') then
    create trigger init_user_tab_permissions_trigger
    after insert on public.users
    for each row execute function public.init_user_tab_permissions();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_users') then
    create trigger set_updated_at_users before update on public.users
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_settings') then
    create trigger set_updated_at_settings before update on public.settings
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_user_tab_permissions') then
    create trigger set_updated_at_user_tab_permissions before update on public.user_tab_permissions
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_tasks') then
    create trigger set_updated_at_tasks before update on public.tasks
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_meetings') then
    create trigger set_updated_at_meetings before update on public.meetings
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_clients') then
    create trigger set_updated_at_clients before update on public.clients
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_gst_tasks') then
    create trigger set_updated_at_gst_tasks before update on public.gst_tasks
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_quotations') then
    create trigger set_updated_at_quotations before update on public.quotations
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_invoices') then
    create trigger set_updated_at_invoices before update on public.invoices
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_sops') then
    create trigger set_updated_at_sops before update on public.sops
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_income_tax_clients') then
    create trigger set_updated_at_income_tax_clients before update on public.income_tax_clients
    for each row execute function public.set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'set_updated_at_income_tax_client_years') then
    create trigger set_updated_at_income_tax_client_years before update on public.income_tax_client_years
    for each row execute function public.set_updated_at();
  end if;
end $$;

-- ============================================================================
-- 6. ENABLE ROW LEVEL SECURITY
-- ============================================================================

alter table public.users enable row level security;
alter table public.settings enable row level security;
alter table public.user_tab_permissions enable row level security;
alter table public.clients enable row level security;
alter table public.tasks enable row level security;
alter table public.meetings enable row level security;
alter table public.gst_tasks enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.sops enable row level security;
alter table public.sop_files enable row level security;
alter table public.income_tax_clients enable row level security;
alter table public.income_tax_client_years enable row level security;

-- ============================================================================
-- 7. RLS POLICIES
-- ============================================================================

-- Users policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='Anyone can read users') then
    create policy "Anyone can read users" on public.users for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='Anyone can insert users') then
    create policy "Anyone can insert users" on public.users for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='Users can update own profile') then
    create policy "Users can update own profile" on public.users for update using (true);
  end if;
end $$;

-- Settings policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='settings' and policyname='Users can read own settings') then
    create policy "Users can read own settings" on public.settings for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='settings' and policyname='Users can update own settings') then
    create policy "Users can update own settings" on public.settings for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='settings' and policyname='Users can insert own settings') then
    create policy "Users can insert own settings" on public.settings for insert with check (true);
  end if;
end $$;

-- User tab permissions policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_tab_permissions' and policyname='Users can read user_tab_permissions') then
    create policy "Users can read user_tab_permissions" on public.user_tab_permissions for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_tab_permissions' and policyname='Users can insert user_tab_permissions') then
    create policy "Users can insert user_tab_permissions" on public.user_tab_permissions for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_tab_permissions' and policyname='Users can update user_tab_permissions') then
    create policy "Users can update user_tab_permissions" on public.user_tab_permissions for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_tab_permissions' and policyname='Users can delete user_tab_permissions') then
    create policy "Users can delete user_tab_permissions" on public.user_tab_permissions for delete using (true);
  end if;
end $$;

-- Clients policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='clients' and policyname='Users can read clients') then
    create policy "Users can read clients" on public.clients for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='clients' and policyname='Users can insert clients') then
    create policy "Users can insert clients" on public.clients for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='clients' and policyname='Users can update clients') then
    create policy "Users can update clients" on public.clients for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='clients' and policyname='Users can delete clients') then
    create policy "Users can delete clients" on public.clients for delete using (true);
  end if;
end $$;

-- Tasks policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tasks' and policyname='Users can read tasks') then
    create policy "Users can read tasks" on public.tasks for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tasks' and policyname='Users can insert tasks') then
    create policy "Users can insert tasks" on public.tasks for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tasks' and policyname='Users can update tasks') then
    create policy "Users can update tasks" on public.tasks for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tasks' and policyname='Users can delete tasks') then
    create policy "Users can delete tasks" on public.tasks for delete using (true);
  end if;
end $$;

-- Meetings policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='meetings' and policyname='Users can read meetings') then
    create policy "Users can read meetings" on public.meetings for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='meetings' and policyname='Users can insert meetings') then
    create policy "Users can insert meetings" on public.meetings for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='meetings' and policyname='Users can update meetings') then
    create policy "Users can update meetings" on public.meetings for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='meetings' and policyname='Users can delete meetings') then
    create policy "Users can delete meetings" on public.meetings for delete using (true);
  end if;
end $$;

-- GST Tasks policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='gst_tasks' and policyname='gst_tasks_select') then
    create policy gst_tasks_select on public.gst_tasks for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='gst_tasks' and policyname='gst_tasks_insert') then
    create policy gst_tasks_insert on public.gst_tasks for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='gst_tasks' and policyname='gst_tasks_update') then
    create policy gst_tasks_update on public.gst_tasks for update using (true);
  end if;
end $$;

-- Quotations policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotations' and policyname='Users can read quotations') then
    create policy "Users can read quotations" on public.quotations for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotations' and policyname='Users can insert quotations') then
    create policy "Users can insert quotations" on public.quotations for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotations' and policyname='Users can update quotations') then
    create policy "Users can update quotations" on public.quotations for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotations' and policyname='Users can delete quotations') then
    create policy "Users can delete quotations" on public.quotations for delete using (true);
  end if;
end $$;

-- Quotation items policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotation_items' and policyname='Users can read quotation_items') then
    create policy "Users can read quotation_items" on public.quotation_items for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotation_items' and policyname='Users can insert quotation_items') then
    create policy "Users can insert quotation_items" on public.quotation_items for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotation_items' and policyname='Users can update quotation_items') then
    create policy "Users can update quotation_items" on public.quotation_items for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quotation_items' and policyname='Users can delete quotation_items') then
    create policy "Users can delete quotation_items" on public.quotation_items for delete using (true);
  end if;
end $$;

-- Invoices policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoices' and policyname='Users can read invoices') then
    create policy "Users can read invoices" on public.invoices for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoices' and policyname='Users can insert invoices') then
    create policy "Users can insert invoices" on public.invoices for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoices' and policyname='Users can update invoices') then
    create policy "Users can update invoices" on public.invoices for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoices' and policyname='Users can delete invoices') then
    create policy "Users can delete invoices" on public.invoices for delete using (true);
  end if;
end $$;

-- Invoice items policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoice_items' and policyname='Users can read invoice_items') then
    create policy "Users can read invoice_items" on public.invoice_items for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoice_items' and policyname='Users can insert invoice_items') then
    create policy "Users can insert invoice_items" on public.invoice_items for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoice_items' and policyname='Users can update invoice_items') then
    create policy "Users can update invoice_items" on public.invoice_items for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='invoice_items' and policyname='Users can delete invoice_items') then
    create policy "Users can delete invoice_items" on public.invoice_items for delete using (true);
  end if;
end $$;

-- SOPs policies (without authentication requirement - app uses custom auth)
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sops' and policyname='Users can read sops') then
    create policy "Users can read sops" on public.sops for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sops' and policyname='Users can insert sops') then
    create policy "Users can insert sops" on public.sops for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sops' and policyname='Users can update sops') then
    create policy "Users can update sops" on public.sops for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sops' and policyname='Users can delete sops') then
    create policy "Users can delete sops" on public.sops for delete using (true);
  end if;
end $$;

-- SOP files policies (without authentication requirement - app uses custom auth)
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sop_files' and policyname='Users can read sop_files') then
    create policy "Users can read sop_files" on public.sop_files for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sop_files' and policyname='Users can insert sop_files') then
    create policy "Users can insert sop_files" on public.sop_files for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sop_files' and policyname='Users can update sop_files') then
    create policy "Users can update sop_files" on public.sop_files for update using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sop_files' and policyname='Users can delete sop_files') then
    create policy "Users can delete sop_files" on public.sop_files for delete using (true);
  end if;
end $$;

-- Income tax clients policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_clients' and policyname='Users can read income_tax_clients') then
    create policy "Users can read income_tax_clients" on public.income_tax_clients for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_clients' and policyname='Users can insert income_tax_clients') then
    create policy "Users can insert income_tax_clients" on public.income_tax_clients for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_clients' and policyname='Users can update income_tax_clients') then
    create policy "Users can update income_tax_clients" on public.income_tax_clients for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_clients' and policyname='Users can delete income_tax_clients') then
    create policy "Users can delete income_tax_clients" on public.income_tax_clients for delete using (true);
  end if;
end $$;

-- Income tax client years policies
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_client_years' and policyname='Users can read income_tax_client_years') then
    create policy "Users can read income_tax_client_years" on public.income_tax_client_years for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_client_years' and policyname='Users can insert income_tax_client_years') then
    create policy "Users can insert income_tax_client_years" on public.income_tax_client_years for insert with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_client_years' and policyname='Users can update income_tax_client_years') then
    create policy "Users can update income_tax_client_years" on public.income_tax_client_years for update using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='income_tax_client_years' and policyname='Users can delete income_tax_client_years') then
    create policy "Users can delete income_tax_client_years" on public.income_tax_client_years for delete using (true);
  end if;
end $$;

-- ============================================================================
-- 8. STORAGE BUCKET AND POLICIES
-- ============================================================================

-- Create sop-files bucket
insert into storage.buckets (id, name, public)
values ('sop-files', 'sop-files', true)
on conflict (id) do nothing;

-- Storage policies for sop-files bucket
-- Note: Includes both authenticated and anon policies for flexibility
do $$ begin
  -- INSERT policies (both authenticated and anon for custom auth compatibility)
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow authenticated uploads to sop-files') then
    create policy "Allow authenticated uploads to sop-files"
    on storage.objects for insert to authenticated
    with check (bucket_id = 'sop-files');
  end if;
  
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow anon uploads to sop-files') then
    create policy "Allow anon uploads to sop-files"
    on storage.objects for insert to anon
    with check (bucket_id = 'sop-files');
  end if;
  
  -- SELECT policies
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow authenticated reads from sop-files') then
    create policy "Allow authenticated reads from sop-files"
    on storage.objects for select to authenticated
    using (bucket_id = 'sop-files');
  end if;
  
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow public reads from sop-files') then
    create policy "Allow public reads from sop-files"
    on storage.objects for select to anon
    using (bucket_id = 'sop-files');
  end if;
  
  -- DELETE policies
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow authenticated deletes from sop-files') then
    create policy "Allow authenticated deletes from sop-files"
    on storage.objects for delete to authenticated
    using (bucket_id = 'sop-files');
  end if;
  
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow anon deletes from sop-files') then
    create policy "Allow anon deletes from sop-files"
    on storage.objects for delete to anon
    using (bucket_id = 'sop-files');
  end if;
  
  -- UPDATE policies
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow authenticated updates to sop-files') then
    create policy "Allow authenticated updates to sop-files"
    on storage.objects for update to authenticated
    using (bucket_id = 'sop-files');
  end if;
  
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Allow anon updates to sop-files') then
    create policy "Allow anon updates to sop-files"
    on storage.objects for update to anon
    using (bucket_id = 'sop-files');
  end if;
end $$;

-- ============================================================================
-- 9. DATA INITIALIZATION
-- ============================================================================

-- Initialize tab permissions for existing users
do $$ 
declare
  user_record record;
  tab text;
  all_tabs text[] := array['dashboard','tasks','meetings','quotations','invoices','sop','clients','income-tax','users','settings'];
  allowed_tabs text[];
begin
  for user_record in select id, role from public.users loop
    if user_record.role = 'founder' then
      allowed_tabs := all_tabs;
    elsif user_record.role = 'cashier' then
      allowed_tabs := array['dashboard','tasks','meetings','quotations','invoices','sop','clients','income-tax','settings'];
    elsif user_record.role = 'staff' then
      allowed_tabs := array['dashboard','tasks','meetings','clients','income-tax','sop','settings'];
    else
      allowed_tabs := array['dashboard','tasks','meetings','clients','income-tax','sop','settings'];
    end if;

    foreach tab in array all_tabs loop
      insert into public.user_tab_permissions (user_id, tab_key, enabled)
      values (user_record.id, tab, tab = any(allowed_tabs))
      on conflict (user_id, tab_key) do update set enabled = excluded.enabled;
    end loop;
  end loop;
end $$;

-- ============================================================================
-- SCHEMA SETUP COMPLETE
-- ============================================================================
