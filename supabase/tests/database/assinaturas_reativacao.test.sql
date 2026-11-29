-- pgTAP: reativar uma assinatura pausada NÃO cobra de volta as datas puladas na pausa.
-- Correção em 20261129120000_assinatura_reativar_sem_retroativo.sql: o trigger
-- `roll_billing_on_reactivation` anda `next_billing_date` até hoje ao reativar.
begin;
select plan(5);

create temp table _rea as
with nu as (
  insert into auth.users (id, aud, role, email, encrypted_password,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user, is_anonymous)
  values (gen_random_uuid(), 'authenticated', 'authenticated',
    'reativ_' || gen_random_uuid() || '@local.test', '', '{}', '{}', now(), now(), false, false)
  returning id
),
nw as (
  insert into public.workspaces (name, type, created_by)
  select 'pgtap_reativ_' || substr(md5(random()::text), 1, 8), 'shared', id from nu
  returning id, created_by
),
nm as (
  insert into public.workspace_members (workspace_id, user_id, role)
  select id, created_by, 'owner' from nw
  returning workspace_id
)
select (select id from nw) as ws_id, (select created_by from nw) as user_id, (select count(*) from nm) as ok;

-- Pausada desde o cadastro: o seed lança a 1ª cobrança (hoje − 95 dias) e avança a próxima
-- data um mês; a pausa a deixa parada ~2 meses atrás.
insert into public.workspace_subscriptions (
  id, workspace_id, user_id, name, amount, billing_interval, currency,
  start_date, next_billing_date, is_active
)
select '00000000-0000-4000-e100-000000000001', ws_id, user_id, 'pgtap pausada', 10, 'monthly', 'BRL',
  public.app_today() - 95, public.app_today() - 95, false
from _rea;

select is(
  (select count(*)::int from public.transactions where subscription_id = '00000000-0000-4000-e100-000000000001'),
  1, 'fixture: só a primeira cobrança do cadastro existe'
);

select public.run_subscription_billing();
select is(
  (select count(*)::int from public.transactions where subscription_id = '00000000-0000-4000-e100-000000000001'),
  1, 'pausada não cobra (guarda)'
);

update public.workspace_subscriptions set is_active = true
where id = '00000000-0000-4000-e100-000000000001';

select cmp_ok(
  (select next_billing_date from public.workspace_subscriptions where id = '00000000-0000-4000-e100-000000000001'),
  '>=', public.app_today(),
  'reativar leva a próxima data para hoje ou depois'
);

select public.run_subscription_billing();
select is(
  (select count(*)::int from public.transactions where subscription_id = '00000000-0000-4000-e100-000000000001'),
  1, 'reativar não gera cobrança retroativa das datas puladas'
);

select is(
  (select billing_anchor_day from public.workspace_subscriptions where id = '00000000-0000-4000-e100-000000000001'),
  extract(day from public.app_today() - 95)::smallint,
  'a âncora do dia continua a do cadastro'
);

select * from finish();
rollback;
