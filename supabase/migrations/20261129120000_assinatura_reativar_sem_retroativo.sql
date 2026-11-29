-- Reativar uma assinatura pausada não cobra as datas puladas na pausa.
--
-- O defeito: `charge_subscription_cycle` só anda `next_billing_date` com a
-- assinatura ativa. Na pausa a data fica parada no passado e, ao reativar, o cron
-- lançava uma cobrança por período até hoje.
--
-- A correção: ao passar de pausada a ativa, a próxima data anda pela agenda (dia
-- âncora e periodicidade) até hoje ou depois. Uma cobrança que cai hoje continua
-- sendo lançada pelo cron.
--
-- O nome do trigger vem depois de `maintain_billing_anchor_day` na ordem
-- alfabética, que é a ordem em que o Postgres dispara os BEFORE: a âncora é lida
-- antes do avanço e não muda. Compatível com o front de main (nada muda na API).

create or replace function public.roll_billing_on_reactivation()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_today date := public.app_today();
  v_next date := new.next_billing_date;
  v_guard int := 0;
begin
  if old.is_active is distinct from false
     or new.is_active is distinct from true
     or v_next is null
     or v_next >= v_today then
    return new;
  end if;

  while v_next < v_today and v_guard < 1000 loop
    v_next := public.next_subscription_billing_date(v_next, new.billing_interval, new.billing_anchor_day);
    v_guard := v_guard + 1;
  end loop;
  new.next_billing_date := v_next;
  return new;
end;
$$;

revoke all on function public.roll_billing_on_reactivation() from public, anon, authenticated;

drop trigger if exists roll_billing_on_reactivation on public.workspace_subscriptions;
create trigger roll_billing_on_reactivation
  before update of is_active on public.workspace_subscriptions
  for each row execute function public.roll_billing_on_reactivation();
