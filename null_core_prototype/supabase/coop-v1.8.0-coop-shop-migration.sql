-- NULL//CORE V1.8.0 — rank-gated cooperative exchange.
-- Run after coop-v1.7.9-battle-leaderboard-migration.sql and V1.7.9.2 status hotfix.

create table if not exists public.coop_shop_purchases (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key(user_id,item_id)
);
alter table public.coop_shop_purchases enable row level security;
drop policy if exists "users read own coop shop purchases" on public.coop_shop_purchases;
create policy "users read own coop shop purchases" on public.coop_shop_purchases for select to authenticated using (auth.uid()=user_id);
grant select on public.coop_shop_purchases to authenticated;

create or replace function public.coop_purchase_shop_item(p_item_id text)
returns jsonb
language plpgsql security definer
set search_path=public,auth,pg_temp
as $$
declare
  v_user uuid:=auth.uid(); v_cost integer; v_limit integer; v_min_cr integer;
  v_cr integer; v_cc integer; v_bought integer; v_name text;
begin
  if v_user is null then raise exception '请先登录'; end if;
  select cost,lim,min_cr,item_name into v_cost,v_limit,v_min_cr,v_name from (values
    ('beacon_r1',100,2,0,'招募信标 ×160'),('sr_select',200,1,0,'SR 自选'),('collaborator_permit',300,1,0,'协同者'),
    ('beacon_r2',100,2,100,'招募信标 ×160'),('sr_core_select',150,1,100,'SR 核心自选'),
    ('beacon_r3',100,3,300,'招募信标 ×160'),('prism_elite_skin',350,1,300,'棱镜·协同精锐'),('coop_core_r3',150,1,300,'协同者核心'),
    ('beacon_r4',100,3,600,'招募信标 ×160'),('ssr_select',350,1,600,'SSR 自选'),
    ('beacon_r5',100,4,1000,'招募信标 ×160'),('ssr_core_select',250,1,1000,'SSR 核心自选'),
    ('beacon_r6',100,5,1600,'招募信标 ×160'),('judge_commander_skin',500,1,1600,'裁决者·零域统领'),('coop_core_r6',150,2,1600,'协同者核心'),
    ('beacon_r7',100,6,2400,'招募信标 ×160'),('ssr_select_r7',350,1,2400,'SSR 自选'),('ssr_core_select_r7',250,1,2400,'SSR 核心自选'),
    ('beacon_r8',100,7,3500,'招募信标 ×160'),('mechanist_crown_skin',750,1,3500,'机械师·虚空冠冕'),('coop_core_r8',150,2,3500,'协同者核心')
  ) as catalog(item_id,cost,lim,min_cr,item_name) where item_id=p_item_id;
  if v_cost is null then raise exception '未知的协同商城商品'; end if;

  insert into public.coop_player_stats(user_id,cr,cc,wins,matches,updated_at)
  values(v_user,0,0,0,0,now()) on conflict(user_id) do nothing;
  select cr,cc into v_cr,v_cc from public.coop_player_stats where user_id=v_user for update;
  if coalesce(v_cr,0)<v_min_cr then raise exception '段位未达到该商品的解锁要求'; end if;
  select quantity into v_bought from public.coop_shop_purchases where user_id=v_user and item_id=p_item_id for update;
  v_bought:=coalesce(v_bought,0);
  if v_bought>=v_limit then raise exception '该商品已达到限购次数'; end if;
  if coalesce(v_cc,0)<v_cost then raise exception '协同凭证 CC 不足'; end if;

  update public.coop_player_stats set cc=cc-v_cost,updated_at=now() where user_id=v_user returning cc into v_cc;
  insert into public.coop_shop_purchases(user_id,item_id,quantity,updated_at)
  values(v_user,p_item_id,1,now())
  on conflict(user_id,item_id) do update set quantity=coop_shop_purchases.quantity+1,updated_at=now();
  return jsonb_build_object('success',true,'item_id',p_item_id,'item_name',v_name,'cc_balance',v_cc,'purchased',v_bought+1,'limit',v_limit);
end;
$$;
revoke all on function public.coop_purchase_shop_item(text) from public;
grant execute on function public.coop_purchase_shop_item(text) to authenticated;
