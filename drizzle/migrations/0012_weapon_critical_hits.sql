ALTER TABLE public.items ADD COLUMN crit_threshold integer, ADD COLUMN crit_multiplier integer;
ALTER TABLE public.combats ADD COLUMN crit_threshold integer, ADD COLUMN crit_multiplier integer, ADD COLUMN is_critical boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.items_guard()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE p jsonb;
BEGIN
 NEW.name:=btrim(NEW.name); NEW.category:=btrim(NEW.category); NEW.damage_formula:=btrim(NEW.damage_formula);
 NEW.damage_type_custom:=btrim(NEW.damage_type_custom); NEW.effect_description:=btrim(NEW.effect_description);
 IF NEW.category_type<>'outro' THEN NEW.category:=''; END IF;
 IF NEW.deals_damage THEN
  IF NEW.damage_formula='' THEN RAISE EXCEPTION 'Informe a fórmula de dano do item'; END IF;
  p:=public.parse_damage_formula(NEW.damage_formula);
  IF NEW.damage_type<>'outro' THEN NEW.damage_type_custom:=''; END IF;
 ELSE
  NEW.damage_formula:=''; NEW.damage_type:=''; NEW.damage_type_custom:='';
 END IF;
 IF NEW.category_type<>'arma' OR NOT NEW.deals_damage THEN
  NEW.crit_threshold:=NULL; NEW.crit_multiplier:=NULL;
 ELSIF (NEW.crit_threshold IS NULL) <> (NEW.crit_multiplier IS NULL) THEN
  RAISE EXCEPTION 'Informe margem de ameaça e multiplicador juntos';
 ELSIF NEW.crit_threshold IS NOT NULL THEN
  IF NEW.crit_threshold NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Margem de ameaça entre 1 e 20'; END IF;
  IF NEW.crit_multiplier NOT BETWEEN 2 AND 10 THEN RAISE EXCEPTION 'Multiplicador crítico entre 2 e 10'; END IF;
  IF (SELECT sum((g->>'count')::integer) FROM jsonb_array_elements(p->'dice') g)*NEW.crit_multiplier>100 THEN RAISE EXCEPTION 'O dano crítico excederia 100 dados'; END IF;
 END IF;
 IF NEW.category_type<>'consumivel' THEN NEW.consumable_mode:='manual'; NEW.effect_description:=''; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.bonuses) b WHERE jsonb_typeof(b)<>'object' OR jsonb_typeof(b->'description')<>'string' OR jsonb_typeof(b->'value')<>'string' OR length(b->>'description')>200 OR length(b->>'value')>60)
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.attributes||NEW.properties) b WHERE jsonb_typeof(b)<>'object' OR jsonb_typeof(b->'name')<>'string' OR jsonb_typeof(b->'value')<>'string' OR length(b->>'name')>80 OR length(b->>'value')>200)
 THEN RAISE EXCEPTION 'Propriedades do item inválidas'; END IF;
 IF TG_OP='UPDATE' AND NEW.campaign_id<>OLD.campaign_id THEN RAISE EXCEPTION 'Não é permitido mover o item'; END IF;
 NEW.updated_at:=now(); RETURN NEW;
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
 INSERT INTO public.combats(campaign_id,created_by,attacker_character_id,attacker_name,attacker_attribute_id,attacker_attribute_name,attacker_value,item_id,item_name,damage_formula,defender_character_id,defender_name,crit_threshold,crit_multiplier)
 VALUES(a.campaign_id,auth.uid(),a.id,a.name,_attribute,an,av,it.id,coalesce(it.name,''),CASE WHEN it.deals_damage THEN coalesce(it.damage_formula,'') ELSE '' END,d.id,d.name,
  CASE WHEN it.category_type='arma' AND it.deals_damage AND it.crit_multiplier IS NOT NULL THEN it.crit_threshold END,
  CASE WHEN it.category_type='arma' AND it.deals_damage AND it.crit_threshold IS NOT NULL THEN it.crit_multiplier END) RETURNING * INTO cb;
 r:=public.combat_roll_d20(cb,a.id,av,'attack',left('Ataque de '||a.name||' contra '||d.name||' ('||an||')',120));
 UPDATE public.combats SET attack_results=r.results,attack_highest=(SELECT max(v) FROM unnest(r.results) v) WHERE id=cb.id RETURNING * INTO cb;
 UPDATE public.dice_rolls SET combat_data=combat_data||jsonb_build_object('attribute',an,'attribute_value',av,'crit_threshold',cb.crit_threshold,'crit_multiplier',cb.crit_multiplier) WHERE id=r.id;
 RETURN cb;
END $function$;

CREATE OR REPLACE FUNCTION public.combat_defend(_combat uuid)
 RETURNS combats LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE cb public.combats; d public.characters; r public.dice_rolls; dh integer; dv integer; dn text; outcome text; tb text:=''; crit boolean;
BEGIN
 SELECT * INTO cb FROM public.combats WHERE id=_combat FOR UPDATE;
 IF NOT FOUND OR NOT public.is_member(cb.campaign_id,auth.uid()) THEN RAISE EXCEPTION 'Combate indisponível'; END IF;
 IF cb.status<>'awaiting_defense' THEN RAISE EXCEPTION 'Não é o momento da defesa'; END IF;
 SELECT * INTO d FROM public.characters WHERE id=cb.defender_character_id AND (owner_id=auth.uid() OR public.is_mestra(campaign_id,auth.uid()));
 IF NOT FOUND THEN RAISE EXCEPTION 'Só quem controla o defensor pode rolar a defesa'; END IF;
 SELECT * INTO dn,dv FROM public.character_attribute(d,cb.defender_attribute_id);
 r:=public.combat_roll_d20(cb,d.id,dv,'defense',left('Defesa de '||d.name||' contra '||cb.attacker_name||' ('||dn||')',120));
 dh:=(SELECT max(v) FROM unnest(r.results) v);
 IF cb.attack_highest>dh THEN outcome:='attacker_won';
 ELSIF dh>cb.attack_highest THEN outcome:='defender_won';
 ELSIF cb.attacker_value>dv THEN outcome:='attacker_won'; tb:='Empate nos dados ('||dh||'); '||cb.attacker_attribute_name||' '||cb.attacker_value||' supera '||dn||' '||dv;
 ELSIF dv>cb.attacker_value THEN outcome:='defender_won'; tb:='Empate nos dados ('||dh||'); '||dn||' '||dv||' supera '||cb.attacker_attribute_name||' '||cb.attacker_value;
 ELSE outcome:='awaiting_reroll'; tb:='Empate nos dados ('||dh||') e nos atributos ('||dv||'); nova rolagem necessária';
 END IF;
 crit:=outcome='attacker_won' AND cb.damage_formula<>'' AND cb.crit_threshold IS NOT NULL AND cb.crit_multiplier IS NOT NULL AND cb.attack_highest>=cb.crit_threshold;
 UPDATE public.combats SET defense_results=r.results,defense_highest=dh,defender_value=dv,defender_attribute_name=dn,status=outcome,tiebreak=tb,is_critical=crit,updated_at=now() WHERE id=cb.id RETURNING * INTO cb;
 UPDATE public.dice_rolls SET combat_data=combat_data||jsonb_build_object('attribute',dn,'attribute_value',dv,'attack_attribute',cb.attacker_attribute_name,'attack_value',cb.attacker_value,'attack_results',to_jsonb(cb.attack_results),'attack_highest',cb.attack_highest,'defense_highest',dh,'tiebreak',tb,'outcome',outcome,'critical',crit,'crit_threshold',cb.crit_threshold,'crit_multiplier',cb.crit_multiplier) WHERE id=r.id;
 RETURN cb;
END $function$;

CREATE OR REPLACE FUNCTION public.combat_damage(_combat uuid)
 RETURNS combats LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE cb public.combats; a public.characters; p jsonb; r public.dice_rolls;
BEGIN
 SELECT * INTO cb FROM public.combats WHERE id=_combat FOR UPDATE;
 IF NOT FOUND OR cb.status<>'attacker_won' THEN RAISE EXCEPTION 'O dano só pode ser rolado após o atacante vencer'; END IF;
 IF cb.damage_formula='' THEN RAISE EXCEPTION 'Este ataque não usa item com dano'; END IF;
 SELECT * INTO a FROM public.characters WHERE id=cb.attacker_character_id AND (owner_id=auth.uid() OR public.is_mestra(campaign_id,auth.uid()));
 IF NOT FOUND THEN RAISE EXCEPTION 'Só quem controla o atacante pode rolar o dano'; END IF;
 p:=public.parse_damage_formula(cb.damage_formula);
 IF cb.is_critical THEN
  p:=jsonb_set(p,'{dice}',(SELECT jsonb_agg(jsonb_build_object('sides',(g->>'sides')::integer,'count',(g->>'count')::integer*cb.crit_multiplier) ORDER BY o) FROM jsonb_array_elements(p->'dice') WITH ORDINALITY x(g,o)));
 END IF;
 r:=public.roll_dice_combined(cb.campaign_id,p->'dice',CASE WHEN jsonb_array_length(p->'dice')=1 THEN 'individual' ELSE 'combined' END,(p->>'modifier')::integer,left(CASE WHEN cb.is_critical THEN 'Dano crítico de ' ELSE 'Dano de ' END||cb.item_name||' em '||cb.defender_name,120),a.id);
 UPDATE public.dice_rolls SET roll_mode='combat',combat_data=jsonb_build_object('combat_id',cb.id,'phase','damage','round',cb.round,'attacker',cb.attacker_name,'defender',cb.defender_name,'item',cb.item_name,'formula',cb.damage_formula,'critical',cb.is_critical,'crit_threshold',cb.crit_threshold,'crit_multiplier',cb.crit_multiplier,'final_formula',r.expression) WHERE id=r.id;
 UPDATE public.combats SET damage_total=r.total,damage_roll_id=r.id,status='damage_rolled',updated_at=now() WHERE id=cb.id RETURNING * INTO cb;
 RETURN cb;
END $function$;