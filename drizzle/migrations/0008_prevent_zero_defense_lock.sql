CREATE OR REPLACE FUNCTION public.combat_set_defense(_combat uuid, _attribute text)
RETURNS public.combats LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE cb public.combats; d public.characters; dn text; dv integer;
BEGIN
 SELECT * INTO cb FROM public.combats WHERE id=_combat FOR UPDATE;
 IF NOT FOUND OR NOT public.is_mestra(cb.campaign_id,auth.uid()) THEN RAISE EXCEPTION 'Só a mestra define o atributo de defesa'; END IF;
 IF cb.status<>'awaiting_defense_attribute' THEN RAISE EXCEPTION 'A defesa já foi definida'; END IF;
 SELECT * INTO d FROM public.characters WHERE id=cb.defender_character_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Defensor não existe mais'; END IF;
 SELECT * INTO dn,dv FROM public.character_attribute(d,_attribute);
 IF dv < 1 OR dv > 100 THEN RAISE EXCEPTION 'O atributo defensivo precisa ser um inteiro entre 1 e 100'; END IF;
 UPDATE public.combats SET defender_attribute_id=_attribute,defender_attribute_name=dn,defender_value=dv,status='awaiting_defense',updated_at=now() WHERE id=cb.id RETURNING * INTO cb;
 RETURN cb;
END $function$;