-- NULL//CORE V1.8.1: allow administrator mail attachments to grant cooperative CR and CC.
-- Run after coop-v1.7.9-battle-leaderboard-migration.sql and admin-mail.sql.
-- Claim remains atomic and one-time; balances are updated server-side.
create or replace function public.nullcore_claim_mail(p_user_id uuid, p_mail_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  m public.player_mails%rowtype;
  save jsonb;
  data jsonb;
  g jsonb;
  e jsonb;
  a jsonb;
  k text;
  v numeric;
  obj jsonb;
  arr jsonb;
  item jsonb;
begin
  select * into m from public.player_mails where id = p_mail_id and recipient_id = p_user_id for update;
  if not found then raise exception '邮件不存在'; end if;
  if m.claimed_at is not null then raise exception '附件已经领取'; end if;
  select save_data into save from public.player_saves where user_id = p_user_id for update;
  if save is null then save := jsonb_build_object('schema',1,'data','{}'::jsonb); end if;
  data := coalesce(save->'data','{}'::jsonb);
  a := coalesce(m.attachments,'{}'::jsonb);

  -- Cooperative rating and credits are stored in coop_player_stats, not local save data.
  if greatest(0,coalesce((a->>'cr')::integer,0)) > 0 or greatest(0,coalesce((a->>'cc')::integer,0)) > 0 then
    insert into public.coop_player_stats(user_id,cr,cc,wins,matches,updated_at)
    values(p_user_id,greatest(0,coalesce((a->>'cr')::integer,0)),greatest(0,coalesce((a->>'cc')::integer,0)),0,0,now())
    on conflict(user_id) do update set cr=coop_player_stats.cr+excluded.cr,cc=coop_player_stats.cc+excluded.cc,updated_at=now();
  end if;

  begin g := (data->>'nullcore.gacha.v1')::jsonb; exception when others then g := '{}'::jsonb; end;
  g := coalesce(g,'{}'::jsonb);
  foreach k in array array['signalUnits','currency','newYearEmblems'] loop
    v := greatest(0,coalesce((a->>k)::numeric,0));
    if v > 0 then g := jsonb_set(g, array[k], to_jsonb(coalesce((g->>k)::numeric,0)+v), true); end if;
  end loop;
  obj := coalesce(g->'cores','{}'::jsonb);
  for k,v in select key, value::text::numeric from jsonb_each_text(coalesce(a->'cores','{}'::jsonb)) loop
    if v > 0 then obj := jsonb_set(obj,array[k],to_jsonb(coalesce((obj->>k)::numeric,0)+v),true); end if;
  end loop;
  g := jsonb_set(g,'{cores}',obj,true);
  arr := coalesce(g->'ownedCharacters','[]'::jsonb);
  for item in select value from jsonb_array_elements(coalesce(a->'characters','[]'::jsonb)) loop
    if not exists(select 1 from jsonb_array_elements(arr) x where x = item) then arr := arr || jsonb_build_array(item); end if;
  end loop;
  g := jsonb_set(g,'{ownedCharacters}',arr,true);
  data := jsonb_set(data,'{nullcore.gacha.v1}',to_jsonb(g::text),true);

  begin e := (data->>'nullcore.event.v1')::jsonb; exception when others then e := '{}'::jsonb; end;
  e := coalesce(e,'{}'::jsonb);
  v := greatest(0,coalesce((a->>'eventTokens')::numeric,0));
  if v > 0 then e := jsonb_set(e,'{tokens}',to_jsonb(coalesce((e->>'tokens')::numeric,0)+v),true); end if;
  obj := coalesce(e->'vouchers','{}'::jsonb);
  for k,v in select key, value::text::numeric from jsonb_each_text(coalesce(a->'vouchers','{}'::jsonb)) loop
    if v > 0 then obj := jsonb_set(obj,array[k],to_jsonb(coalesce((obj->>k)::numeric,0)+v),true); end if;
  end loop;
  e := jsonb_set(e,'{vouchers}',obj,true);
  data := jsonb_set(data,'{nullcore.event.v1}',to_jsonb(e::text),true);

  obj := coalesce((data->>'nullcore.admin.items.v1')::jsonb,'{}'::jsonb);
  for item in select value from jsonb_array_elements(coalesce(a->'items','[]'::jsonb)) loop
    k := item->>'id'; v := greatest(0,coalesce((item->>'count')::numeric,1));
    if k is not null and v > 0 then obj := jsonb_set(obj,array[k],to_jsonb(coalesce((obj->>k)::numeric,0)+v),true); end if;
  end loop;
  data := jsonb_set(data,'{nullcore.admin.items.v1}',to_jsonb(obj::text),true);
  save := jsonb_set(save,'{data}',data,true);
  save := jsonb_set(save,'{saved_at}',to_jsonb(now()::text),true);
  insert into public.player_saves(user_id,save_data,updated_at) values(p_user_id,save,now())
    on conflict(user_id) do update set save_data=excluded.save_data, updated_at=excluded.updated_at;
  update public.player_mails set claimed_at=now(), read_at=coalesce(read_at,now()) where id=m.id;
  return jsonb_build_object('ok',true,'mailId',m.id);
end;
$$;
revoke all on function public.nullcore_claim_mail(uuid,uuid) from public, anon, authenticated;
grant execute on function public.nullcore_claim_mail(uuid,uuid) to service_role;
