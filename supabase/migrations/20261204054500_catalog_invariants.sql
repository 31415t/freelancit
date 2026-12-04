create function public.protect_category_workflow_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    new.is_default is distinct from old.is_default
    or new.archived_at is distinct from old.archived_at
  ) and (
    current_user <> 'postgres'
    or current_setting('app.allow_category_workflow', true) is distinct from 'on'
  )
  then
    raise exception 'Use the category workflow functions to change default or archive state'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger categories_protect_workflow_fields
  before update on public.categories
  for each row execute function public.protect_category_workflow_fields();

create function public.validate_active_template_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_archived_at timestamptz;
begin
  if tg_op = 'UPDATE' and new.category_id is not distinct from old.category_id then
    return new;
  end if;

  select archived_at
  into v_archived_at
  from public.categories
  where user_id = new.user_id
    and id = new.category_id
  for share;

  if not found or v_archived_at is not null then
    raise exception 'An active category is required for a project template'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger project_templates_require_active_category
  before insert or update of category_id on public.project_templates
  for each row execute function public.validate_active_template_category();

create function public.validate_active_project_references()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_archived_at timestamptz;
begin
  if tg_op = 'INSERT' or new.category_id is distinct from old.category_id then
    select archived_at
    into v_archived_at
    from public.categories
    where user_id = new.user_id
      and id = new.category_id
    for share;

    if not found or v_archived_at is not null then
      raise exception 'An active category is required for a project'
        using errcode = 'check_violation';
    end if;
  end if;

  if tg_op = 'INSERT' or new.client_id is distinct from old.client_id then
    select archived_at
    into v_archived_at
    from public.clients
    where user_id = new.user_id
      and id = new.client_id
    for share;

    if not found or v_archived_at is not null then
      raise exception 'An active client is required for a project'
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

create trigger projects_require_active_references
  before insert or update of category_id, client_id on public.projects
  for each row execute function public.validate_active_project_references();

create function public.create_category(p_name text, p_is_default boolean)
returns public.categories
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_category public.categories;
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;
  if p_name is null or length(btrim(p_name)) = 0 or p_is_default is null then
    raise exception 'Category values are invalid'
      using errcode = 'check_violation';
  end if;

  if p_is_default then
    perform set_config('app.allow_category_workflow', 'on', true);
    update public.categories
    set is_default = false
    where user_id = v_user_id
      and is_default;
  end if;

  insert into public.categories (user_id, name, is_default)
  values (v_user_id, btrim(p_name), p_is_default)
  returning * into v_category;

  return v_category;
end;
$$;

create function public.update_category(
  p_category_id uuid,
  p_name text,
  p_is_default boolean
)
returns public.categories
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_category public.categories;
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;
  if p_name is null or length(btrim(p_name)) = 0 or p_is_default is null then
    raise exception 'Category values are invalid'
      using errcode = 'check_violation';
  end if;

  select *
  into v_category
  from public.categories
  where user_id = v_user_id
    and id = p_category_id
  for update;

  if not found then
    raise exception 'Category not found'
      using errcode = 'no_data_found';
  end if;
  if p_is_default and v_category.archived_at is not null then
    raise exception 'An archived category cannot be the default'
      using errcode = 'check_violation';
  end if;
  if not p_is_default and v_category.is_default and not exists (
    select 1
    from public.categories
    where user_id = v_user_id
      and id <> p_category_id
      and is_default
      and archived_at is null
  ) then
    raise exception 'At least one active default category is required'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.allow_category_workflow', 'on', true);

  if p_is_default then
    update public.categories
    set is_default = false
    where user_id = v_user_id
      and id <> p_category_id
      and is_default;
  end if;

  update public.categories
  set name = btrim(p_name), is_default = p_is_default
  where user_id = v_user_id
    and id = p_category_id
  returning * into v_category;

  return v_category;
end;
$$;

create function public.archive_category(
  p_category_id uuid,
  p_archived_at timestamptz
)
returns public.categories
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_category public.categories;
  v_replacement_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  select *
  into v_category
  from public.categories
  where user_id = v_user_id
    and id = p_category_id
  for update;

  if not found then
    raise exception 'Category not found'
      using errcode = 'no_data_found';
  end if;

  if p_archived_at is not null and v_category.is_default then
    select id
    into v_replacement_id
    from public.categories
    where user_id = v_user_id
      and id <> p_category_id
      and archived_at is null
    order by is_default desc, created_at, id
    limit 1
    for update;

    if not found then
      raise exception 'Set another default category before archiving this one'
        using errcode = 'check_violation';
    end if;
  end if;

  perform set_config('app.allow_category_workflow', 'on', true);

  if p_archived_at is not null and v_category.is_default then
    update public.categories
    set is_default = false
    where user_id = v_user_id
      and id = p_category_id;

    update public.categories
    set is_default = true
    where user_id = v_user_id
      and id = v_replacement_id;
  end if;

  update public.categories
  set archived_at = p_archived_at
  where user_id = v_user_id
    and id = p_category_id
  returning * into v_category;

  return v_category;
end;
$$;

create function public.prevent_base_currency_rebase()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.base_currency is distinct from old.base_currency
    and (
      exists (
        select 1 from public.payments where user_id = new.id
      )
      or exists (
        select 1 from public.expenses where user_id = new.id
      )
    )
  then
    raise exception 'Base currency cannot change after financial movements exist'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger profiles_prevent_base_currency_rebase
  before update of base_currency on public.profiles
  for each row execute function public.prevent_base_currency_rebase();

revoke all on function public.protect_category_workflow_fields()
  from public, anon, authenticated;
revoke all on function public.validate_active_template_category()
  from public, anon, authenticated, service_role;
revoke all on function public.validate_active_project_references()
  from public, anon, authenticated, service_role;
revoke all on function public.create_category(text, boolean)
  from public, anon;
revoke all on function public.update_category(uuid, text, boolean)
  from public, anon;
revoke all on function public.archive_category(uuid, timestamptz)
  from public, anon;
revoke all on function public.prevent_base_currency_rebase()
  from public, anon, authenticated;

revoke insert, update, delete on public.categories
  from anon, authenticated;
grant select on public.categories to authenticated;

revoke delete on
  public.clients,
  public.project_templates,
  public.projects,
  public.recurring_rules
from anon, authenticated;

revoke insert, update, delete on
  public.status_history,
  public.recurring_occurrences
from anon, authenticated;

revoke insert, delete on public.profiles
  from anon, authenticated;

grant execute on function public.create_category(text, boolean)
  to authenticated;
grant execute on function public.update_category(uuid, text, boolean)
  to authenticated;
grant execute on function public.archive_category(uuid, timestamptz)
  to authenticated;
