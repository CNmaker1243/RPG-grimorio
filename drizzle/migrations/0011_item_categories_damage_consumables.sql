ALTER TABLE public.items
 ADD COLUMN category_type text NOT NULL DEFAULT 'outro',
 ADD COLUMN deals_damage boolean NOT NULL DEFAULT false,
 ADD COLUMN damage_type text NOT NULL DEFAULT '',
 ADD COLUMN damage_type_custom text NOT NULL DEFAULT '',
 ADD COLUMN consumable_mode text NOT NULL DEFAULT 'manual',
 ADD COLUMN effect_description text NOT NULL DEFAULT '';
ALTER TABLE public.items
 ADD CONSTRAINT items_category_type CHECK (category_type IN ('arma','armadura','consumivel','ferramenta','acessorio','equipamento','outro')),
 ADD CONSTRAINT items_damage_type CHECK (damage_type IN ('','cortante','perfurante','impacto','fogo','gelo','eletrico','veneno','magico','outro')),
 ADD CONSTRAINT items_damage_type_custom_len CHECK (length(damage_type_custom)<=40),
 ADD CONSTRAINT items_consumable_mode CHECK (consumable_mode IN ('manual','automatic')),
 ADD CONSTRAINT items_effect_len CHECK (length(effect_description)<=2000);
COMMENT ON COLUMN public.items.category IS 'Custom category label; used when category_type = outro (legacy free-text category preserved)';

UPDATE public.items SET deals_damage = (damage_formula <> ''),
 category_type = CASE lower(translate(btrim(category),'áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeiooouc aaaaeeiooouc'))
  WHEN 'arma' THEN 'arma' WHEN 'armas' THEN 'arma' WHEN 'armadura' THEN 'armadura' WHEN 'armaduras' THEN 'armadura'
  WHEN 'consumivel' THEN 'consumivel' WHEN 'consumiveis' THEN 'consumivel' WHEN 'ferramenta' THEN 'ferramenta' WHEN 'ferramentas' THEN 'ferramenta'
  WHEN 'acessorio' THEN 'acessorio' WHEN 'acessorios' THEN 'acessorio' WHEN 'equipamento' THEN 'equipamento' WHEN 'equipamentos' THEN 'equipamento'
  ELSE 'outro' END;
UPDATE public.items SET category='' WHERE category_type<>'outro';

ALTER TABLE public.dice_rolls ADD COLUMN item_use_data jsonb;

CREATE OR REPLACE FUNCTION public.items_guard()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
 NEW.name:=btrim(NEW.name); NEW.category:=btrim(NEW.category); NEW.damage_formula:=btrim(NEW.damage_formula);
 NEW.damage_type_custom:=btrim(NEW.damage_type_custom); NEW.effect_description:=btrim(NEW.effect_description);
 IF NEW.category_type<>'outro' THEN NEW.category:=''; END IF;
 IF NEW.deals_damage THEN
  IF NEW.damage_formula='' THEN RAISE EXCEPTION 'Informe a fórmula de dano do item'; END IF;
  PERFORM public.parse_damage_formula(NEW.damage_formula);
  IF NEW.damage_type<>'outro' THEN NEW.damage_type_custom:=''; END IF;
 ELSE
  NEW.damage_formula:=''; NEW.damage_type:=''; NEW.damage_type_custom:='';
 END IF;
 IF NEW.category_type<>'consumivel' THEN NEW.consumable_mode:='manual'; NEW.effect_description:=''; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.bonuses) b WHERE jsonb_typeof(b)<>'object' OR jsonb_typeof(b->'description')<>'string' OR jsonb_typeof(b->'value')<>'string' OR length(b->>'description')>200 OR length(b->>'value')>60)
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.attributes||NEW.properties) b WHERE jsonb_typeof(b)<>'object' OR jsonb_typeof(b->'name')<>'string' OR jsonb_typeof(b->'value')<>'string' OR length(b->>'name')>80 OR length(b->>'value')>200)
 THEN RAISE EXCEPTION 'Propriedades do item inválidas'; END IF;
 IF TG_OP='UPDATE' AND NEW.campaign_id<>OLD.campaign_id THEN RAISE EXCEPTION 'Não é permitido mover o item'; END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.combat_roll_d20(_cb combats, _character uuid, _count integer, _phase text, _label text)
 RETURNS dice_rolls LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r public.dice_rolls;
BEGIN
 IF _count<1 THEN RAISE EXCEPTION 'O atributo precisa ser pelo menos 1 para rolar'; END IF;
 IF _count>100 THEN RAISE EXCEPTION 'Máximo de 100 dados por rolagem'; END IF;
 r:=public.roll_dice_combined(_cb.campaign_id,jsonb_build_array(jsonb_build_object('sides',20,'count',_count)),'individual',0,_label,_character);
 UPDATE public.dice_rolls SET roll_mode='combat',combat_data=jsonb_build_object('combat_id',_cb.id,'phase',_phase,'round',_cb.round,'attacker',_cb.attacker_name,'defender',_cb.defender_name,'item',_cb.item_name,'item_id',_cb.item_id,'highest',(SELECT max(v) FROM unnest(r.results) v)) WHERE id=r.id RETURNING * INTO r;
 RETURN r;
END $function$;

CREATE OR REPLACE FUNCTION public.combat_attack(_attacker uuid, _attribute text, _defender uuid, _item uuid DEFAULT NULL::uuid)
 RETURNS combats LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE a public.characters; d public.characters; it public.items; cb public.combats; an text; av integer; r public.dice_rolls;
BEGIN
 SELECT * INTO a FROM public.characters WHERE id=_attacker AND (owner_id=auth.uid() OR public.is_mestra(campaign_id,auth.uid()));
 IF NOT FOUND THEN RAISE EXCEPTION 'Personagem atacante indisponível'; END IF;
 SELECT * INTO d FROM public.characters WHERE id=_defender AND campaign_id=a.campaign_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Defensor indisponível'; END IF;
 IF d.id=a.id THEN RAISE EXCEPTION 'Escolha outro personagem como defensor'; END IF;
 IF _item IS NOT NULL THEN
  SELECT i.* INTO it FROM public.items i JOIN public.character_items ci ON ci.item_id=i.id AND ci.character_id=a.id WHERE i.id=_item;
  IF NOT FOUND THEN RAISE EXCEPTION 'Este item não está na ficha do atacante'; END IF;
 END IF;
 SELECT * INTO an,av FROM public.character_attribute(a,_attribute);
 INSERT INTO public.combats(campaign_id,created_by,attacker_character_id,attacker_name,attacker_attribute_id,attacker_attribute_name,attacker_value,item_id,item_name,damage_formula,defender_character_id,defender_name)
 VALUES(a.campaign_id,auth.uid(),a.id,a.name,_attribute,an,av,it.id,coalesce(it.name,''),CASE WHEN it.deals_damage THEN coalesce(it.damage_formula,'') ELSE '' END,d.id,d.name) RETURNING * INTO cb;
 r:=public.combat_roll_d20(cb,a.id,av,'attack',left('Ataque de '||a.name||' contra '||d.name||' ('||an||')',120));
 UPDATE public.combats SET attack_results=r.results,attack_highest=(SELECT max(v) FROM unnest(r.results) v) WHERE id=cb.id RETURNING * INTO cb;
 UPDATE public.dice_rolls SET combat_data=combat_data||jsonb_build_object('attribute',an,'attribute_value',av) WHERE id=r.id;
 RETURN cb;
END $function$;

CREATE OR REPLACE FUNCTION public.use_consumable(_request uuid, _link uuid)
 RETURNS dice_rolls LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid:=auth.uid(); l public.character_items; it public.items; c public.characters; r public.dice_rolls; uname text; remaining integer;
BEGIN
 IF uid IS NULL OR _request IS NULL THEN RAISE EXCEPTION 'Entre para usar itens'; END IF;
 SELECT * INTO r FROM public.dice_rolls WHERE id=_request;
 IF FOUND THEN
  IF r.user_id<>uid OR r.roll_mode<>'item_use' THEN RAISE EXCEPTION 'Solicitação inválida'; END IF;
  RETURN r;
 END IF;
 SELECT * INTO l FROM public.character_items WHERE id=_link FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Este item não está mais no inventário'; END IF;
 SELECT * INTO c FROM public.characters WHERE id=l.character_id AND campaign_id=l.campaign_id;
 IF NOT FOUND OR NOT public.is_member(l.campaign_id,uid) OR NOT (c.owner_id=uid OR public.is_mestra(l.campaign_id,uid)) THEN RAISE EXCEPTION 'Você só pode usar itens dos seus personagens'; END IF;
 SELECT * INTO it FROM public.items WHERE id=l.item_id AND campaign_id=l.campaign_id;
 IF NOT FOUND OR it.category_type<>'consumivel' THEN RAISE EXCEPTION 'Este item não é consumível'; END IF;
 IF it.consumable_mode<>'manual' THEN RAISE EXCEPTION 'O efeito automático ainda não está disponível; use o modo manual'; END IF;
 IF l.quantity<1 THEN RAISE EXCEPTION 'Quantidade indisponível'; END IF;
 remaining:=l.quantity-1;
 IF remaining=0 THEN DELETE FROM public.character_items WHERE id=l.id; ELSE UPDATE public.character_items SET quantity=remaining WHERE id=l.id; END IF;
 SELECT display_name INTO uname FROM public.profiles WHERE id=uid;
 INSERT INTO public.dice_rolls(id,campaign_id,user_id,expression,results,total,label,roll_mode,character_id,character_name,roller_name,item_use_data)
 VALUES(_request,l.campaign_id,uid,'','{}',0,left('Uso de '||it.name,120),'item_use',c.id,c.name,coalesce(nullif(uname,''),'Sem nome'),
  jsonb_build_object('item_id',it.id,'item_name',it.name,'effect',it.effect_description,'mode','manual','quantity_before',l.quantity,'quantity_after',remaining))
 RETURNING * INTO r;
 RETURN r;
END $function$;
REVOKE EXECUTE ON FUNCTION public.use_consumable(uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.use_consumable(uuid,uuid) TO authenticated, service_role;