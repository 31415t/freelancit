create type public.profile_role as enum ('freelancer', 'client');
create type public.client_type as enum ('person', 'company');
create type public.project_status as enum (
  'active',
  'paused',
  'completed',
  'cancelled'
);
create type public.billing_mode as enum ('fixed', 'recurring');
create type public.payment_kind as enum ('payment', 'refund', 'discount');
create type public.recurring_kind as enum ('expense', 'income');
create type public.recurrence_cycle as enum (
  'weekly',
  'monthly',
  'quarterly',
  'yearly'
);
create type public.occurrence_status as enum ('pending', 'confirmed', 'skipped');

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  base_currency char(3) not null default 'USD'
    check (base_currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'America/Port-au-Prince',
  role public.profile_role not null default 'freelancer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  is_default boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create unique index categories_user_name_lower_unique
  on public.categories (user_id, lower(name));
create unique index categories_one_default_per_user
  on public.categories (user_id)
  where is_default;

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  type public.client_type not null,
  first_name text,
  last_name text,
  company_name text,
  address text,
  phone text,
  email text,
  is_self boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  check (
    (type = 'person' and last_name is not null and length(btrim(last_name)) > 0)
    or (type = 'company' and company_name is not null and length(btrim(company_name)) > 0)
  ),
  check (not is_self or type = 'person')
);

create unique index clients_one_self_per_user
  on public.clients (user_id)
  where is_self;

create table public.project_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  category_id uuid not null,
  delivery_days integer not null check (delivery_days > 0),
  min_price numeric(14, 2) not null check (min_price >= 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  deliverables text[] not null default '{}',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, category_id)
    references public.categories (user_id, id) on delete restrict
);

create unique index project_templates_user_name_lower_unique
  on public.project_templates (user_id, lower(name));

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  client_id uuid not null,
  category_id uuid not null,
  template_id uuid,
  name text not null check (length(btrim(name)) > 0),
  status public.project_status not null default 'active',
  billing_mode public.billing_mode not null default 'fixed',
  start_date date not null,
  due_date date,
  completed_at date,
  total_price numeric(14, 2),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  retained_amount numeric(14, 2) not null default 0
    check (retained_amount >= 0),
  retained_fx_rate numeric(18, 8) not null default 1
    check (retained_fx_rate > 0),
  deliverables jsonb not null default '[]'::jsonb
    check (jsonb_typeof(deliverables) = 'array'),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, client_id)
    references public.clients (user_id, id) on delete restrict,
  foreign key (user_id, category_id)
    references public.categories (user_id, id) on delete restrict,
  foreign key (user_id, template_id)
    references public.project_templates (user_id, id) on delete restrict,
  check (due_date is null or due_date >= start_date),
  check (
    (billing_mode = 'fixed' and total_price is not null and total_price >= 0)
    or (billing_mode = 'recurring' and total_price is null)
  ),
  check ((status = 'completed') = (completed_at is not null))
);

create index projects_user_status_idx on public.projects (user_id, status);
create index projects_user_due_date_idx on public.projects (user_id, due_date);
create index projects_client_idx on public.projects (user_id, client_id);
create index projects_category_idx on public.projects (user_id, category_id);

create table public.work_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  project_id uuid not null,
  work_date date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, work_date),
  foreign key (user_id, project_id)
    references public.projects (user_id, id) on delete restrict
);

create table public.status_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  project_id uuid not null,
  from_status public.project_status,
  to_status public.project_status not null,
  changed_on date not null,
  created_at timestamptz not null default now(),
  foreign key (user_id, project_id)
    references public.projects (user_id, id) on delete restrict
);

create index status_history_project_changed_on_idx
  on public.status_history (user_id, project_id, changed_on);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  project_id uuid not null,
  kind public.payment_kind not null,
  amount numeric(14, 2) not null check (amount > 0),
  fx_rate numeric(18, 8) not null check (fx_rate > 0),
  amount_base numeric(14, 2)
    generated always as (round(amount * fx_rate, 2)) stored,
  occurred_on date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, project_id)
    references public.projects (user_id, id) on delete restrict
);

create index payments_project_idx on public.payments (user_id, project_id);
create index payments_user_occurred_on_idx
  on public.payments (user_id, occurred_on);

create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  kind public.recurring_kind not null,
  project_id uuid,
  description text not null check (length(btrim(description)) > 0),
  amount numeric(14, 2) not null check (amount > 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  cycle public.recurrence_cycle not null,
  next_due_on date not null,
  end_on date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, project_id)
    references public.projects (user_id, id) on delete restrict,
  check (end_on is null or end_on >= next_due_on),
  check (kind <> 'income' or project_id is not null)
);

create index recurring_rules_user_active_due_idx
  on public.recurring_rules (user_id, is_active, next_due_on);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  project_id uuid,
  description text not null check (length(btrim(description)) > 0),
  amount numeric(14, 2) not null check (amount > 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  fx_rate numeric(18, 8) not null check (fx_rate > 0),
  amount_base numeric(14, 2)
    generated always as (round(amount * fx_rate, 2)) stored,
  incurred_on date not null,
  recurring_rule_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, project_id)
    references public.projects (user_id, id) on delete restrict,
  foreign key (user_id, recurring_rule_id)
    references public.recurring_rules (user_id, id) on delete restrict
);

create index expenses_user_incurred_on_idx
  on public.expenses (user_id, incurred_on);
create index expenses_project_idx on public.expenses (user_id, project_id);

create table public.recurring_occurrences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  rule_id uuid not null,
  due_on date not null,
  status public.occurrence_status not null default 'pending',
  confirmed_amount numeric(14, 2),
  payment_id uuid,
  expense_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (rule_id, due_on),
  foreign key (user_id, rule_id)
    references public.recurring_rules (user_id, id) on delete restrict,
  foreign key (user_id, payment_id)
    references public.payments (user_id, id) on delete restrict,
  foreign key (user_id, expense_id)
    references public.expenses (user_id, id) on delete restrict,
  check (confirmed_amount is null or confirmed_amount > 0),
  check (payment_id is null or expense_id is null)
);

create index recurring_occurrences_user_status_due_idx
  on public.recurring_occurrences (user_id, status, due_on);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Freelancer'
  );

  insert into public.profiles (id, display_name)
  values (new.id, v_display_name);

  insert into public.categories (user_id, name, is_default)
  values
    (new.id, 'Graphic design', false),
    (new.id, 'Développement web', false),
    (new.id, 'Tutorat', false),
    (new.id, 'Montage vidéo', false),
    (new.id, 'Rédaction', false),
    (new.id, 'Traduction', false),
    (new.id, 'Comptabilité', false),
    (new.id, 'Marketing digital', false),
    (new.id, 'Photographie', false),
    (new.id, 'Autre', true);

  insert into public.clients (
    user_id,
    type,
    first_name,
    last_name,
    is_self
  )
  values (new.id, 'person', v_display_name, 'Personnel', true);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.validate_project_status_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'active' and new.status in ('paused', 'completed', 'cancelled'))
      or (old.status = 'paused' and new.status in ('active', 'completed', 'cancelled'))
      or (old.status in ('completed', 'cancelled') and new.status = 'active')
    ) then
      raise exception 'Invalid project status transition'
        using errcode = 'check_violation';
    end if;

    if new.status = 'completed' then
      new.completed_at := coalesce(new.completed_at, current_date);
    else
      new.completed_at := null;
    end if;
  end if;

  return new;
end;
$$;

create trigger projects_validate_status_change
  before update of status on public.projects
  for each row execute function public.validate_project_status_change();

create function public.record_project_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.status_history (
      user_id,
      project_id,
      from_status,
      to_status,
      changed_on
    )
    values (new.user_id, new.id, null, new.status, new.start_date);
  elsif new.status is distinct from old.status then
    insert into public.status_history (
      user_id,
      project_id,
      from_status,
      to_status,
      changed_on
    )
    values (
      new.user_id,
      new.id,
      old.status,
      new.status,
      coalesce(
        nullif(current_setting('app.changed_on', true), '')::date,
        current_date
      )
    );
  end if;

  return new;
end;
$$;

create trigger projects_record_status
  after insert or update of status on public.projects
  for each row execute function public.record_project_status();

create function public.set_project_status(
  p_project_id uuid,
  p_status public.project_status,
  p_changed_on date
)
returns public.projects
language plpgsql
set search_path = ''
as $$
declare
  v_project public.projects;
begin
  if p_changed_on is null then
    raise exception 'A change date is required'
      using errcode = 'not_null_violation';
  end if;

  perform set_config('app.changed_on', p_changed_on::text, true);

  update public.projects
  set
    status = p_status,
    completed_at = case
      when p_status = 'completed' then p_changed_on
      else null
    end
  where id = p_project_id
    and user_id = (select auth.uid())
  returning * into v_project;

  if not found then
    raise exception 'Project not found'
      using errcode = 'no_data_found';
  end if;

  return v_project;
end;
$$;

create function public.reject_personal_project_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.projects p
    join public.clients c
      on c.user_id = p.user_id
      and c.id = p.client_id
    where p.user_id = new.user_id
      and p.id = new.project_id
      and c.is_self
  ) then
    raise exception 'Payments are not allowed for personal projects'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger payments_reject_personal_project
  before insert or update of user_id, project_id on public.payments
  for each row execute function public.reject_personal_project_payment();

create function public.validate_recurring_rule_project()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'income' and not exists (
    select 1
    from public.projects p
    where p.user_id = new.user_id
      and p.id = new.project_id
      and p.billing_mode = 'recurring'
  ) then
    raise exception 'Income recurrence must target a recurring project'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger recurring_rules_validate_project
  before insert or update of kind, project_id, user_id
  on public.recurring_rules
  for each row execute function public.validate_recurring_rule_project();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();
create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();
create trigger project_templates_set_updated_at
  before update on public.project_templates
  for each row execute function public.set_updated_at();
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();
create trigger work_logs_set_updated_at
  before update on public.work_logs
  for each row execute function public.set_updated_at();
create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();
create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();
create trigger recurring_rules_set_updated_at
  before update on public.recurring_rules
  for each row execute function public.set_updated_at();
create trigger recurring_occurrences_set_updated_at
  before update on public.recurring_occurrences
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.clients enable row level security;
alter table public.project_templates enable row level security;
alter table public.projects enable row level security;
alter table public.work_logs enable row level security;
alter table public.status_history enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.recurring_occurrences enable row level security;

create policy "Users manage their profile"
  on public.profiles for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Users manage their categories"
  on public.categories for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users read their clients"
  on public.clients for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users create regular clients"
  on public.clients for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not is_self
  );

create policy "Users update regular clients"
  on public.clients for update to authenticated
  using (
    user_id = (select auth.uid())
    and not is_self
  )
  with check (
    user_id = (select auth.uid())
    and not is_self
  );

create policy "Users manage their project templates"
  on public.project_templates for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their projects"
  on public.projects for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their work logs"
  on public.work_logs for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users read their status history"
  on public.status_history for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users manage their payments"
  on public.payments for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their expenses"
  on public.expenses for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their recurring rules"
  on public.recurring_rules for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their recurring occurrences"
  on public.recurring_occurrences for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, update on public.profiles to authenticated;
grant select, insert, update on
  public.categories,
  public.clients,
  public.project_templates,
  public.projects,
  public.recurring_rules
to authenticated;
grant select, insert, update, delete on public.work_logs to authenticated;
grant select, insert, update, delete on
  public.payments,
  public.expenses
to authenticated;
grant select on public.recurring_occurrences to authenticated;
grant select on public.status_history to authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.validate_project_status_change()
  from public, anon, authenticated;
revoke all on function public.record_project_status()
  from public, anon, authenticated;
revoke all on function public.reject_personal_project_payment()
  from public, anon, authenticated;
revoke all on function public.validate_recurring_rule_project()
  from public, anon, authenticated;
revoke all on function public.set_project_status(
  uuid,
  public.project_status,
  date
) from public, anon;
grant execute on function public.set_project_status(
  uuid,
  public.project_status,
  date
) to authenticated;
