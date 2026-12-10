CREATE TABLE public.skill_test_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
 requester_id uuid NOT NULL,
 character_id uuid REFERENCES public.characters(id) ON DELETE SET NULL,
 skill_id uuid REFERENCES public.sheet_skills(id) ON DELETE SET NULL,
 requester_name text NOT NULL DEFAULT '',
 character_name text NOT NULL DEFAULT '',
 skill_name text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','resolved')),
 difficulty integer,
 roll_id uuid REFERENCES public.dice_rolls(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 resolved_at timestamptz
);
GRANT SELECT ON public.skill_test_requests TO authenticated;
GRANT ALL ON public.skill_test_requests TO service_role;
ALTER TABLE public.skill_test_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "requests read campaign members" ON public.skill_test_requests FOR SELECT TO authenticated USING ((select public.is_member(campaign_id,(select auth.uid()))));
CREATE INDEX skill_test_requests_campaign_status_created_idx ON public.skill_test_requests(campaign_id,status,created_at DESC);
CREATE INDEX skill_test_requests_requester_created_idx ON public.skill_test_requests(requester_id,created_at DESC);
CREATE INDEX skill_test_requests_character_idx ON public.skill_test_requests(character_id);
CREATE INDEX skill_test_requests_skill_idx ON public.skill_test_requests(skill_id);
CREATE INDEX skill_test_requests_roll_idx ON public.skill_test_requests(roll_id);
CREATE UNIQUE INDEX skill_test_requests_one_pending_idx ON public.skill_test_requests(character_id,skill_id) WHERE status='pending';
ALTER PUBLICATION supabase_realtime ADD TABLE public.skill_test_requests;

CREATE OR REPLACE FUNCTION public.request_skill_test(_request uuid,_character uuid,_skill uuid)
RETURNS public.skill_test_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $function$
DECLARE uid uuid:=auth.uid(); c public.characters; s public.sheet_skills; r public.skill_test_requests; uname text;
BEGIN
 IF uid IS NULL OR _request IS NULL THEN RAISE EXCEPTION 'Entre para solicitar um teste'; END IF;
 SELECT * INTO c FROM public.characters WHERE id=_character FOR SHARE;
 IF NOT FOUND OR c.owner_id<>uid OR NOT public.is_member(c.campaign_id,uid) THEN RAISE EXCEPTION 'Selecione um personagem próprio desta campanha'; END IF;
 SELECT * INTO s FROM public.sheet_skills WHERE id=_skill AND template_id=c.template_id FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'A perícia não pertence à ficha deste personagem'; END IF;
 SELECT * INTO r FROM public.skill_test_requests WHERE id=_request;
 IF FOUND THEN
  IF r.requester_id<>uid OR r.character_id IS DISTINCT FROM c.id OR r.skill_id IS DISTINCT FROM s.id THEN RAISE EXCEPTION 'Solicitação inválida'; END IF;
  RETURN r;
 END IF;
 SELECT display_name INTO uname FROM public.profiles WHERE id=uid;
 INSERT INTO public.skill_test_requests(id,campaign_id,requester_id,character_id,skill_id,requester_name,character_name,skill_name)
 VALUES(_request,c.campaign_id,uid,c.id,s.id,coalesce(nullif(uname,''),'Sem nome'),c.name,s.name)
 ON CONFLICT DO NOTHING RETURNING * INTO r;
 IF r.id IS NULL THEN
  SELECT * INTO r FROM public.skill_test_requests WHERE id=_request;
  IF FOUND THEN
   IF r.requester_id<>uid OR r.character_id IS DISTINCT FROM c.id OR r.skill_id IS DISTINCT FROM s.id THEN RAISE EXCEPTION 'Solicitação inválida'; END IF;
  ELSE
   SELECT * INTO r FROM public.skill_test_requests WHERE character_id=c.id AND skill_id=s.id AND status='pending';
   IF NOT FOUND THEN RAISE EXCEPTION 'A solicitação mudou; tente novamente'; END IF;
  END IF;
 END IF;
 RETURN r;
END $function$;

CREATE OR REPLACE FUNCTION public.resolve_skill_test(_request uuid,_difficulty integer)
RETURNS public.dice_rolls LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $function$
DECLARE uid uuid:=auth.uid(); q public.skill_test_requests; c public.characters; s public.sheet_skills; t public.sheet_templates; f jsonb; av integer; sv integer; pool integer; successes integer; r public.dice_rolls;
BEGIN
 SELECT * INTO q FROM public.skill_test_requests WHERE id=_request FOR UPDATE;
 IF NOT FOUND OR uid IS NULL OR NOT public.is_member(q.campaign_id,uid) OR NOT public.is_mestra(q.campaign_id,uid) THEN RAISE EXCEPTION 'Somente a mestra pode definir a dificuldade e realizar o teste'; END IF;
 IF q.status='resolved' THEN
  SELECT * INTO r FROM public.dice_rolls WHERE id=q.roll_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Resultado indisponível'; END IF;
  RETURN r;
 END IF;
 IF _difficulty IS NULL OR _difficulty NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Defina uma dificuldade inteira entre 1 e 100'; END IF;
 IF NOT public.is_member(q.campaign_id,q.requester_id) THEN RAISE EXCEPTION 'O solicitante não participa mais desta campanha'; END IF;
 SELECT * INTO c FROM public.characters WHERE id=q.character_id AND campaign_id=q.campaign_id AND owner_id=q.requester_id FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'O personagem não está mais disponível para esta solicitação'; END IF;
 SELECT * INTO s FROM public.sheet_skills WHERE id=q.skill_id AND template_id=c.template_id FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'A perícia não pertence mais à ficha deste personagem'; END IF;
 SELECT * INTO t FROM public.sheet_templates WHERE id=c.template_id AND campaign_id=q.campaign_id FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Modelo de ficha indisponível'; END IF;
 PERFORM public.validate_sheet_values(c.template_id,c.data);
 SELECT value INTO f FROM jsonb_array_elements(t.fields) WHERE value->>'id'=s.attribute_id AND value->>'kind'='attribute';
 IF f IS NULL THEN RAISE EXCEPTION 'Atributo da perícia indisponível'; END IF;
 av:=coalesce((c.data->'values'->>s.attribute_id)::integer,0);
 sv:=coalesce((c.data->'skills'->>s.id::text)::integer,0);
 pool:=av+sv;
 IF pool NOT BETWEEN 0 AND 100 THEN RAISE EXCEPTION 'O teste excede o limite de 100 dados'; END IF;
 IF pool>0 THEN
  r:=public.roll_dice_combined(q.campaign_id,jsonb_build_array(jsonb_build_object('sides',10,'count',pool)),'individual',0,s.name,c.id);
 ELSE
  INSERT INTO public.dice_rolls(campaign_id,user_id,expression,results,total,character_id,character_name,roller_name,label)
  VALUES(q.campaign_id,q.requester_id,'0d10','{}',0,c.id,c.name,q.requester_name,s.name) RETURNING * INTO r;
 END IF;
 SELECT count(*) INTO successes FROM unnest(r.results) v WHERE v>=6;
 UPDATE public.dice_rolls SET user_id=q.requester_id,roller_name=q.requester_name,roll_mode='success',success_data=jsonb_build_object(
 'request_id',q.id,'test_name',s.name,'requester_name',q.requester_name,'resolved_by',uid,
 'attribute_name',f->>'name','attribute_value',av,'skill_name',s.name,'skill_level',sv,
 'dice_count',pool,'successes',successes,'difficulty',_difficulty,'passed',successes>=_difficulty)
 WHERE id=r.id RETURNING * INTO r;
 UPDATE public.skill_test_requests SET status='resolved',difficulty=_difficulty,roll_id=r.id,resolved_at=now() WHERE id=q.id;
 RETURN r;
END $function$;
REVOKE EXECUTE ON FUNCTION public.request_skill_test(uuid,uuid,uuid),public.resolve_skill_test(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_skill_test(uuid,uuid,uuid),public.resolve_skill_test(uuid,integer) TO authenticated,service_role;
REVOKE EXECUTE ON FUNCTION public.roll_success_test(uuid,uuid) FROM authenticated;
COMMENT ON TABLE public.success_tests IS 'DEPRECATED: advance test definitions retained for compatibility; new session tests use skill_test_requests.';
COMMENT ON FUNCTION public.roll_success_test(uuid,uuid) IS 'DEPRECATED: replaced by request_skill_test and GM-only resolve_skill_test; legacy history preserved.';