-- Assinaturas: três periodicidades novas — quinzenal (14 dias), trimestral (3
-- meses) e semestral (6 meses) —, ao lado de semanal, mensal, bimestral e anual.
--
-- Compatível com o front de main: os valores antigos continuam valendo e a
-- regra de avanço deles não muda (os vetores dourados de
-- src/lib/fixtures/billing-calendar-vectors.json seguem iguais e ganham os novos).

-- ─── 1. Os valores aceitos ──────────────────────────────────────────────────
alter table public.workspace_subscriptions
  drop constraint if exists workspace_subscriptions_billing_interval_check;
alter table public.workspace_subscriptions
  add constraint workspace_subscriptions_billing_interval_check
  check (billing_interval = any (array[
    'weekly', 'biweekly', 'monthly', 'bimonthly', 'quarterly', 'semiannual', 'yearly'
  ]::text[]));

-- ─── 2. A regra de avanço ───────────────────────────────────────────────────
-- A mesma de 20260915110000_billing_anchor_timezone.sql, com os três casos novos:
-- quinzenal anda 14 dias; trimestral e semestral andam por mês, na âncora.
create or replace function public.next_subscription_billing_date(
  p_from date,
  p_interval text,
  p_anchor_day integer
)
returns date
language plpgsql
immutable
set search_path = public
as $$
declare
  v_months int;
  v_month date;
  v_last int;
  v_day int;
begin
  if p_from is null then
    return null;
  end if;
  if p_interval = 'weekly' then
    return p_from + 7;
  end if;
  if p_interval = 'biweekly' then
    return p_from + 14;
  end if;

  v_months := case p_interval
    when 'bimonthly' then 2
    when 'quarterly' then 3
    when 'semiannual' then 6
    when 'yearly' then 12
    else 1
  end;
  v_month := (date_trunc('month', p_from) + make_interval(months => v_months))::date;
  v_last := extract(day from (v_month + interval '1 month - 1 day'))::int;
  v_day := least(coalesce(p_anchor_day, extract(day from p_from)::int), v_last);
  return make_date(extract(year from v_month)::int, extract(month from v_month)::int, v_day);
end;
$$;

revoke all on function public.next_subscription_billing_date(date, text, integer) from public, anon, authenticated;
