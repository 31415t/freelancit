create or replace function public.validate_recurring_rule_project()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects;
begin
  if new.kind <> 'income' then
    return new;
  end if;

  select *
  into v_project
  from public.projects
  where user_id = new.user_id
    and id = new.project_id;

  if not found or v_project.billing_mode <> 'recurring' then
    raise exception 'Income recurrence must target a recurring project'
      using errcode = 'check_violation';
  end if;

  if v_project.currency <> new.currency then
    raise exception 'Income recurrence currency must match the project'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create function public.next_recurrence_date(
  p_due_on date,
  p_cycle public.recurrence_cycle
)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_months integer;
  v_month_start date;
  v_last_day date;
begin
  if p_cycle = 'weekly' then
    return p_due_on + 7;
  end if;

  v_months := case p_cycle
    when 'monthly' then 1
    when 'quarterly' then 3
    when 'yearly' then 12
  end;
  v_month_start := (
    date_trunc('month', p_due_on)::date
    + make_interval(months => v_months)
  )::date;
  v_last_day := (v_month_start + interval '1 month - 1 day')::date;

  return v_month_start
    + least(
      extract(day from p_due_on)::integer,
      extract(day from v_last_day)::integer
    )
    - 1;
end;
$$;

create function public._generate_due_occurrences_for_user(
  p_user_id uuid,
  p_through_date date
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rule public.recurring_rules;
  v_due_on date;
  v_last_due_on date;
  v_rule_count integer;
  v_total integer := 0;
  v_created integer;
begin
  if p_user_id is null or p_through_date is null then
    raise exception 'User and generation date are required'
      using errcode = 'not_null_violation';
  end if;

  for v_rule in
    select *
    from public.recurring_rules
    where user_id = p_user_id
      and is_active
    order by id
    for update
  loop
    v_due_on := v_rule.next_due_on;
    v_rule_count := 0;

    while v_due_on <= p_through_date
      and (v_rule.end_on is null or v_due_on <= v_rule.end_on)
    loop
      if v_rule_count >= 500 then
        raise exception 'Recurring rule has more than 500 overdue occurrences'
          using errcode = 'check_violation';
      end if;

      insert into public.recurring_occurrences (user_id, rule_id, due_on)
      values (p_user_id, v_rule.id, v_due_on)
      on conflict (rule_id, due_on) do nothing;
      get diagnostics v_created = row_count;

      v_last_due_on := v_due_on;
      v_rule_count := v_rule_count + 1;
      v_total := v_total + v_created;
      v_due_on := public.next_recurrence_date(v_due_on, v_rule.cycle);
    end loop;

    if v_rule_count > 0 then
      if v_rule.end_on is not null and v_due_on > v_rule.end_on then
        update public.recurring_rules
        set is_active = false, next_due_on = v_last_due_on
        where user_id = p_user_id
          and id = v_rule.id;
      else
        update public.recurring_rules
        set next_due_on = v_due_on
        where user_id = p_user_id
          and id = v_rule.id;
      end if;
    end if;
  end loop;

  return v_total;
end;
$$;

create function public.generate_due_occurrences(
  p_through_date date default current_date
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  return public._generate_due_occurrences_for_user(
    v_user_id,
    p_through_date
  );
end;
$$;

create function public.generate_due_occurrences_for_all(
  p_through_date date default current_date
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_total integer := 0;
begin
  if p_through_date is null then
    raise exception 'Generation date is required'
      using errcode = 'not_null_violation';
  end if;

  for v_user_id in select id from public.profiles order by id loop
    v_total := v_total + public._generate_due_occurrences_for_user(
      v_user_id,
      p_through_date
    );
  end loop;

  return v_total;
end;
$$;

create function public.confirm_recurring_occurrence(
  p_occurrence_id uuid,
  p_confirmed_amount numeric,
  p_fx_rate numeric
)
returns public.recurring_occurrences
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_occurrence public.recurring_occurrences;
  v_rule public.recurring_rules;
  v_project public.projects;
  v_payment_id uuid;
  v_expense_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;
  if p_confirmed_amount is null or p_confirmed_amount <= 0
    or p_fx_rate is null or p_fx_rate <= 0
  then
    raise exception 'Confirmed amount and exchange rate must be positive'
      using errcode = 'check_violation';
  end if;

  select *
  into v_occurrence
  from public.recurring_occurrences
  where user_id = v_user_id
    and id = p_occurrence_id
  for update;

  if not found then
    raise exception 'Recurring occurrence not found'
      using errcode = 'no_data_found';
  end if;
  if v_occurrence.status <> 'pending' then
    raise exception 'Recurring occurrence has already been processed'
      using errcode = 'check_violation';
  end if;

  select *
  into v_rule
  from public.recurring_rules
  where user_id = v_user_id
    and id = v_occurrence.rule_id;

  if not found then
    raise exception 'Recurring rule not found'
      using errcode = 'no_data_found';
  end if;

  if v_rule.kind = 'income' then
    select *
    into v_project
    from public.projects
    where user_id = v_user_id
      and id = v_rule.project_id;

    if not found
      or v_project.billing_mode <> 'recurring'
      or v_project.currency <> v_rule.currency
    then
      raise exception 'Income recurrence project is no longer valid'
        using errcode = 'check_violation';
    end if;

    insert into public.payments (
      user_id,
      project_id,
      kind,
      amount,
      fx_rate,
      occurred_on,
      note
    )
    values (
      v_user_id,
      v_rule.project_id,
      'payment',
      p_confirmed_amount,
      p_fx_rate,
      v_occurrence.due_on,
      v_rule.description
    )
    returning id into v_payment_id;
  else
    insert into public.expenses (
      user_id,
      project_id,
      description,
      amount,
      currency,
      fx_rate,
      incurred_on,
      recurring_rule_id
    )
    values (
      v_user_id,
      v_rule.project_id,
      v_rule.description,
      p_confirmed_amount,
      v_rule.currency,
      p_fx_rate,
      v_occurrence.due_on,
      v_rule.id
    )
    returning id into v_expense_id;
  end if;

  update public.recurring_occurrences
  set
    status = 'confirmed',
    confirmed_amount = p_confirmed_amount,
    payment_id = v_payment_id,
    expense_id = v_expense_id
  where user_id = v_user_id
    and id = p_occurrence_id
  returning * into v_occurrence;

  return v_occurrence;
end;
$$;

create function public.skip_recurring_occurrence(p_occurrence_id uuid)
returns public.recurring_occurrences
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_occurrence public.recurring_occurrences;
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;

  update public.recurring_occurrences
  set status = 'skipped'
  where user_id = v_user_id
    and id = p_occurrence_id
    and status = 'pending'
  returning * into v_occurrence;

  if not found then
    raise exception 'Pending recurring occurrence not found'
      using errcode = 'no_data_found';
  end if;

  return v_occurrence;
end;
$$;

create function public.cancel_project(
  p_project_id uuid,
  p_retained_amount numeric,
  p_retained_fx_rate numeric,
  p_changed_on date,
  p_refund_amount numeric,
  p_refund_fx_rate numeric
)
returns public.projects
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_project public.projects;
  v_net_collected numeric(14, 2);
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;
  if p_retained_amount is null or p_retained_amount < 0
    or p_retained_fx_rate is null or p_retained_fx_rate <= 0
    or p_changed_on is null
  then
    raise exception 'Cancellation values are invalid'
      using errcode = 'check_violation';
  end if;
  if (p_refund_amount is null) <> (p_refund_fx_rate is null)
    or (p_refund_amount is not null and p_refund_amount <= 0)
    or (p_refund_fx_rate is not null and p_refund_fx_rate <= 0)
  then
    raise exception 'Refund amount and rate must both be positive or absent'
      using errcode = 'check_violation';
  end if;

  select *
  into v_project
  from public.projects
  where user_id = v_user_id
    and id = p_project_id
  for update;

  if not found then
    raise exception 'Project not found'
      using errcode = 'no_data_found';
  end if;
  if v_project.status not in ('active', 'paused') then
    raise exception 'Only active or paused projects can be cancelled'
      using errcode = 'check_violation';
  end if;
  if exists (
    select 1
    from public.clients
    where user_id = v_user_id
      and id = v_project.client_id
      and is_self
  ) then
    raise exception 'Personal projects cannot be cancelled'
      using errcode = 'check_violation';
  end if;

  select coalesce(
    sum(
      case kind
        when 'payment' then amount
        when 'refund' then -amount
        else 0
      end
    ),
    0
  )
  into v_net_collected
  from public.payments
  where user_id = v_user_id
    and project_id = p_project_id;

  if p_retained_amount + coalesce(p_refund_amount, 0) > v_net_collected then
    raise exception 'Retained and refunded amounts exceed net collections'
      using errcode = 'check_violation';
  end if;

  perform set_config('app.changed_on', p_changed_on::text, true);

  update public.projects
  set
    status = 'cancelled',
    completed_at = null,
    retained_amount = p_retained_amount,
    retained_fx_rate = p_retained_fx_rate
  where user_id = v_user_id
    and id = p_project_id
  returning * into v_project;

  if p_refund_amount is not null then
    insert into public.payments (
      user_id,
      project_id,
      kind,
      amount,
      fx_rate,
      occurred_on,
      note
    )
    values (
      v_user_id,
      p_project_id,
      'refund',
      p_refund_amount,
      p_refund_fx_rate,
      p_changed_on,
      'Remboursement à l''annulation'
    );
  end if;

  return v_project;
end;
$$;

create function public.validate_daily_tracking(
  p_work_date date,
  p_worked_project_ids uuid[],
  p_completed_project_ids uuid[]
)
returns table (worked_count integer, completed_count integer)
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_active_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication is required'
      using errcode = 'insufficient_privilege';
  end if;
  if p_work_date is null
    or p_worked_project_ids is null
    or p_completed_project_ids is null
  then
    raise exception 'Daily tracking values are required'
      using errcode = 'not_null_violation';
  end if;
  if cardinality(p_worked_project_ids) > 500
    or cardinality(p_completed_project_ids) > 500
  then
    raise exception 'Too many projects in daily tracking'
      using errcode = 'check_violation';
  end if;
  if cardinality(p_worked_project_ids) <> (
    select count(distinct project_id)
    from unnest(p_worked_project_ids) as items(project_id)
  ) or cardinality(p_completed_project_ids) <> (
    select count(distinct project_id)
    from unnest(p_completed_project_ids) as items(project_id)
  ) then
    raise exception 'A project cannot appear more than once'
      using errcode = 'check_violation';
  end if;
  if exists (
    select 1
    from unnest(p_completed_project_ids) as completed(project_id)
    where not (completed.project_id = any(p_worked_project_ids))
  ) then
    raise exception 'Completed projects must also be marked as worked'
      using errcode = 'check_violation';
  end if;

  select count(*)
  into v_active_count
  from public.projects
  where user_id = v_user_id
    and id = any(p_worked_project_ids)
    and status = 'active'
    and archived_at is null;

  if v_active_count <> cardinality(p_worked_project_ids) then
    raise exception 'Daily tracking includes a project that is not active'
      using errcode = 'check_violation';
  end if;

  delete from public.work_logs
  where user_id = v_user_id
    and work_date = p_work_date
    and project_id in (
      select id
      from public.projects
      where user_id = v_user_id
        and status = 'active'
        and archived_at is null
    )
    and not (project_id = any(p_worked_project_ids));

  insert into public.work_logs (user_id, project_id, work_date)
  select v_user_id, worked.project_id, p_work_date
  from unnest(p_worked_project_ids) as worked(project_id)
  on conflict (project_id, work_date)
  do update set note = excluded.note;

  perform set_config('app.changed_on', p_work_date::text, true);

  update public.projects
  set
    status = 'completed',
    completed_at = p_work_date
  where user_id = v_user_id
    and id = any(p_completed_project_ids)
    and status = 'active';

  return query
  select
    cardinality(p_worked_project_ids),
    cardinality(p_completed_project_ids);
end;
$$;

create view public.v_project_financials
with (security_invoker = true)
as
with movement_totals as (
  select
    p.user_id,
    p.id as project_id,
    coalesce(
      sum(pay.amount) filter (where pay.kind = 'discount'),
      0
    ) as discount_total,
    coalesce(
      sum(pay.amount) filter (where pay.kind = 'payment'),
      0
    )
    - coalesce(sum(pay.amount) filter (where pay.kind = 'refund'), 0) as collected,
    coalesce(
      sum(pay.amount_base) filter (where pay.kind = 'payment'),
      0
    )
    - coalesce(
      sum(pay.amount_base) filter (where pay.kind = 'refund'),
      0
    ) as collected_base
  from public.projects p
  left join public.payments pay
    on pay.user_id = p.user_id
    and pay.project_id = p.id
  group by p.user_id, p.id
)
select
  p.user_id,
  p.id as project_id,
  p.status,
  p.billing_mode,
  p.currency,
  coalesce(p.total_price, 0) - mt.discount_total as net_price,
  mt.collected,
  case
    when p.billing_mode = 'recurring' or p.status = 'completed'
      then mt.collected
    when p.status = 'cancelled' then p.retained_amount
    else 0
  end as earned,
  case
    when p.status in ('active', 'paused') then mt.collected
    else 0
  end as due_to_client,
  case
    when p.status = 'cancelled' then 0
    else greatest(coalesce(p.total_price, 0) - mt.discount_total - mt.collected, 0)
  end as outstanding,
  case
    when p.status = 'cancelled'
      then greatest(coalesce(p.total_price, 0) - mt.discount_total - p.retained_amount, 0)
    else 0
  end as lost_revenue,
  case
    when p.billing_mode = 'recurring' or p.status = 'completed'
      then mt.collected_base
    when p.status = 'cancelled'
      then round(p.retained_amount * p.retained_fx_rate, 2)
    else 0
  end as earned_base,
  case
    when p.status in ('active', 'paused') then mt.collected_base
    else 0
  end as due_to_client_base
from public.projects p
join movement_totals mt
  on mt.user_id = p.user_id
  and mt.project_id = p.id;

create view public.v_monthly_summary
with (security_invoker = true)
as
with recognized_payments as (
  select
    p.user_id,
    date_trunc(
      'month',
      case
        when p.billing_mode = 'recurring' then pay.occurred_on
        else greatest(pay.occurred_on, p.completed_at)
      end
    )::date as month,
    sum(
      case when pay.kind = 'refund' then -pay.amount_base else pay.amount_base end
    ) as earned_base,
    0::numeric as expenses_base
  from public.payments pay
  join public.projects p
    on p.user_id = pay.user_id
    and p.id = pay.project_id
  where pay.kind <> 'discount'
    and (
      p.billing_mode = 'recurring'
      or (p.billing_mode = 'fixed' and p.status = 'completed')
    )
  group by p.user_id, month
),
recognized_retained as (
  select
    p.user_id,
    date_trunc('month', latest_cancel.changed_on)::date as month,
    round(p.retained_amount * p.retained_fx_rate, 2) as earned_base,
    0::numeric as expenses_base
  from public.projects p
  join lateral (
    select history.changed_on
    from public.status_history history
    where history.user_id = p.user_id
      and history.project_id = p.id
      and history.to_status = 'cancelled'
    order by history.changed_on desc, history.created_at desc
    limit 1
  ) latest_cancel on true
  where p.status = 'cancelled'
),
monthly_expenses as (
  select
    user_id,
    date_trunc('month', incurred_on)::date as month,
    0::numeric as earned_base,
    sum(amount_base) as expenses_base
  from public.expenses
  group by user_id, month
),
monthly_totals as (
  select user_id, month, earned_base, expenses_base
  from recognized_payments
  union all
  select user_id, month, earned_base, expenses_base
  from recognized_retained
  union all
  select user_id, month, earned_base, expenses_base
  from monthly_expenses
)
select
  user_id,
  month,
  sum(earned_base) as earned_base,
  sum(expenses_base) as expenses_base,
  sum(earned_base) - sum(expenses_base) as margin_base
from monthly_totals
group by user_id, month;

grant select on public.v_project_financials, public.v_monthly_summary
  to authenticated;

revoke all on function public.next_recurrence_date(
  date,
  public.recurrence_cycle
) from public, anon, authenticated, service_role;
revoke all on function public._generate_due_occurrences_for_user(
  uuid,
  date
) from public, anon, authenticated, service_role;
revoke all on function public.generate_due_occurrences(date)
  from public, anon;
revoke all on function public.generate_due_occurrences_for_all(date)
  from public, anon, authenticated;
revoke all on function public.confirm_recurring_occurrence(
  uuid,
  numeric,
  numeric
) from public, anon;
revoke all on function public.skip_recurring_occurrence(uuid)
  from public, anon;
revoke all on function public.cancel_project(
  uuid,
  numeric,
  numeric,
  date,
  numeric,
  numeric
) from public, anon;
revoke all on function public.validate_daily_tracking(
  date,
  uuid[],
  uuid[]
) from public, anon;

grant execute on function public.generate_due_occurrences(date)
  to authenticated;
grant execute on function public.generate_due_occurrences_for_all(date)
  to service_role;
grant execute on function public.confirm_recurring_occurrence(
  uuid,
  numeric,
  numeric
) to authenticated;
grant execute on function public.skip_recurring_occurrence(uuid)
  to authenticated;
grant execute on function public.cancel_project(
  uuid,
  numeric,
  numeric,
  date,
  numeric,
  numeric
) to authenticated;
grant execute on function public.validate_daily_tracking(
  date,
  uuid[],
  uuid[]
) to authenticated;
