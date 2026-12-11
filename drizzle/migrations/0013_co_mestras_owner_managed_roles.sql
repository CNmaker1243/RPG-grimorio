CREATE OR REPLACE FUNCTION public.members_guard()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare owner uuid; uid uuid := auth.uid();
begin
  select owner_id into owner from campaigns where id = coalesce(new.campaign_id, old.campaign_id);
  if tg_op = 'UPDATE' then
    if new.user_id <> old.user_id or new.campaign_id <> old.campaign_id then
      raise exception 'Alteração não permitida';
    end if;
    if new.role <> old.role then
      if old.user_id = owner then raise exception 'A criadora da campanha permanece mestra'; end if;
      if old.user_id = uid then raise exception 'Você não pode alterar seu próprio papel'; end if;
      if uid is not null and uid is distinct from owner then raise exception 'Só a criadora da campanha pode alterar papéis'; end if;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.user_id = owner and owner is not null and exists(select 1 from campaigns where id = old.campaign_id) then
      raise exception 'A criadora não pode ser removida da campanha';
    end if;
    if uid is not null and old.user_id <> uid and uid is distinct from owner and exists(select 1 from campaigns where id = old.campaign_id) then
      raise exception 'Só a criadora da campanha pode remover participantes';
    end if;
    return old;
  end if;
  return new;
end $function$;