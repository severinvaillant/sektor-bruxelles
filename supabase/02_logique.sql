-- SEKTOR : règles du jeu, entièrement côté serveur.

create or replace function sk.dist(a double precision,b double precision,c double precision,d double precision)
returns double precision language sql immutable set search_path='' as $$
  select sqrt(power((c-a)*111195.0,2)+power((d-b)*111195.0*cos(radians((a+c)/2)),2)) $$;

create or replace function sk.ev(g uuid, t int, k text, m text, gmonly boolean default false)
returns void language sql set search_path='' as $$
  insert into sk.events(game,team,kind,msg,gm) values(g,t,k,m,gmonly) $$;

create or replace function sk.stat(t int, k text, n numeric default 1)
returns void language sql set search_path='' as $$
  update sk.teams set stats = jsonb_set(stats,array[k],to_jsonb(coalesce((stats->>k)::numeric,0)+n)) where id=t $$;

create or replace function sk.gain(t int, pts numeric, cr numeric)
returns void language sql set search_path='' as $$
  update sk.teams set score=greatest(0,score+pts), credits=greatest(0,credits+cr) where id=t $$;

create or replace function sk.aux(n text) returns text language sql immutable set search_path='' as $$ select case when n like 'Les %' then 'aux '||substr(n,5) else 'à '||n end $$;

create or replace function sk.des(n text) returns text language sql immutable set search_path='' as $$ select case when n like 'Les %' then 'des '||substr(n,5) else 'de '||n end $$;

create or replace function sk.les(n text) returns text language sql immutable set search_path='' as $$ select case when n like 'Les %' then 'les '||substr(n,5) else n end $$;

create or replace function sk.item_name(k text) returns text language sql immutable set search_path='' as $$
  select case k when 'sonar' then 'Sonar' when 'brouilleur' then 'Brouilleur' when 'mine' then 'Mine'
   when 'bouclier' then 'Bouclier' when 'torpille' then 'Torpille' when 'fumigene' then 'Fumigène'
   when 'trousse' then 'Trousse de secours' when 'malediction' then 'Malédiction' else k end $$;

create or replace function sk.price(k text) returns int language sql immutable set search_path='' as $$
  select case k when 'sonar' then 40 when 'brouilleur' then 40 when 'mine' then 60 when 'bouclier' then 70
   when 'torpille' then 110 when 'fumigene' then 50 when 'trousse' then 35 when 'malediction' then 55 end $$;

create or replace function sk.cd(g uuid, k text) returns timestamptz language sql stable set search_path='' as $$
  select until from sk.cooldowns where game=g and key=k and until>now() $$;

create or replace function sk.set_cd(g uuid, k text, secs int) returns void language sql set search_path='' as $$
  insert into sk.cooldowns values(g,k,now()+make_interval(secs=>secs))
  on conflict(game,key) do update set until=excluded.until $$;

create or replace function sk.is_active(g sk.games, s sk.sectors) returns boolean language sql immutable set search_path='' as $$
  select case when g.phase in (1,2) then true when g.phase=3 then s.inner_zone else false end $$;

create or replace function sk.set_owner(g uuid, s text, t int, l int) returns void language plpgsql set search_path='' as $$
begin
  update sk.holdings set team=case when l<=0 then null else t end, level=greatest(l,0),
    shield_until=case when team is distinct from t then null else shield_until end,
    mine_team=case when team is distinct from t then null else mine_team end
  where game=g and sector=s;
  insert into sk.captures(game,sector,team,level) values(g,s,case when l<=0 then null else t end,greatest(l,0));
end $$;

create or replace function sk.objective(k text) returns jsonb language sql immutable set search_path='' as $$
  select case k
   when 'hauteurs' then '{"nom":"Les Hauteurs","txt":"Au début de l''assaut, tenir au moins 3 de ces 5 lieux : Cathédrale, Parc, Place Royale, Mont des Arts, Sablon.","s":["cathedrale","parc","royale","mont-des-arts","sablon"]}'::jsonb
   when 'ventre' then '{"nom":"Le Ventre de Bruxelles","txt":"Au début de l''assaut, tenir au moins 3 de ces 5 lieux : Grand-Place, Bourse, Saint-Géry, Manneken, Galeries.","s":["grand-place","bourse","saint-gery","manneken","galeries"]}'::jsonb
   when 'secrets' then '{"nom":"Les Coins secrets","txt":"Au début de l''assaut, tenir au moins 3 de ces 5 lieux : Béguinage, Martyrs, Centre BD, Chapelle, Jeu de Balle.","s":["beguinage","martyrs","bd","chapelle","jeu-de-balle"]}'::jsonb
   else '{}'::jsonb end $$;

create or replace function sk.code(n int) returns text language sql volatile set search_path='' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789',1+floor(random()*31)::int,1),'') from generate_series(1,n) $$;

-- ── Présence ────────────────────────────────────────────────────────
-- Un joueur est-il à moins de r mètres ? (avec la tolérance de son GPS)
create or replace function sk.pnear(pid int, la double precision, ln double precision, r double precision)
returns boolean language sql stable set search_path='' as $$
  select exists(select 1 from sk.players p where p.id=pid and p.pos_at>now()-interval '100 seconds' and sk.dist(p.lat,p.lng,la,ln)<=r+least(coalesce(p.acc,20),50)) $$;

-- Joueurs debout d'une équipe à moins de r mètres d'un point
create or replace function sk.around(t int, la double precision, ln double precision, r double precision)
returns int[] language sql stable set search_path='' as $$
  select coalesce(array_agg(p.id),'{}') from sk.players p where p.team=t and p.pos_at>now()-interval '100 seconds' and not coalesce(p.ko_until>now(),false)
    and sk.dist(p.lat,p.lng,la,ln)<=r+least(coalesce(p.acc,20),50) $$;

create or replace function sk.busy(pid int) returns boolean language sql stable set search_path='' as $$
  select exists(select 1 from sk.duels d where d.status in ('defi','live') and pid=any(d.players)) $$;

create or replace function sk.cap8(a double precision,b double precision,c double precision,d double precision) returns text language sql immutable set search_path='' as $$
  select (array['au nord','au nord-est','à l''est','au sud-est','au sud','au sud-ouest','à l''ouest','au nord-ouest'])[1+(round(degrees(atan2((d-b)*cos(radians(a)),c-a))/45)::int+8)%8] $$;

-- ── Comparaison souple des réponses tapées ──────────────────────────
create or replace function sk.norm(t text) returns text language sql immutable set search_path='' as $$
  select trim(regexp_replace(regexp_replace(regexp_replace(translate(lower(coalesce(t,'')),'éèêëàâäáîïíôöóûüùúçñ’`','eeeeaaaaiiiooouuuucn''  '),'\([^)]*\)|\mfeat\M.*|\mft\M.*',' ','g'),'&',' et ','g'),'[^a-z0-9]+',' ','g')) $$;
create or replace function sk.sec_(t text) returns text language sql immutable set search_path='' as $$
  select replace(regexp_replace(sk.norm(t),'^(the|les|le|la|l|un|une|a) ',''),' ','') $$;
create or replace function sk.lev(a text, b text) returns int language plpgsql immutable set search_path='' as $$
declare n int:=length(a); m int:=length(b); p int[]; c int[]; i int; j int;
begin
  if n=0 then return m; end if; if m=0 then return n; end if;
  select array_agg(x) into p from generate_series(0,m) x;
  for i in 1..n loop c := array[i];
    for j in 1..m loop c := c||least(c[j]+1,p[j+1]+1,p[j]+case when substr(a,i,1)=substr(b,j,1) then 0 else 1 end); end loop; p := c; end loop;
  return p[m+1];
end $$;
create or replace function sk.pareil(x text, vrai text, alias text[]) returns boolean language plpgsql immutable set search_path='' as $$
declare a text := left(sk.sec_(x),60); b text; v text;
begin
  if length(a)<2 then return false; end if;
  foreach v in array array[vrai]||alias loop
    b := sk.sec_(v);
    if a=b or (length(b)>=5 and sk.lev(a,b)<=case when length(b)>=13 then 3 when length(b)>=8 then 2 else 1 end) then return true; end if;
  end loop;
  return false;
end $$;
create or replace function sk.song_name(sid int) returns text language sql stable set search_path='' as $$ select artist||', « '||title||' » ('||year||')' from sk.songs where id=sid $$;

-- ── Phases ──────────────────────────────────────────────────────────
create or replace function sk.enter_phase(g uuid, p int) returns void language plpgsql set search_path='' as $$
declare t record; ok boolean; o jsonb;
begin
  if p in (2,3) and (select autopilot from sk.games where id=g) then
    update sk.teams set sonar_until=now()+interval '3 minutes' where game=g;
    perform sk.ev(g,null,'alerte','Projecteurs allumés : positions exactes de tout le monde pendant 3 minutes. En chasse !');
  end if;
  update sk.games set phase=p, phase_left=plan[p+1]*60, hide_scores=(p>=3) where id=g;
  if p=0 then perform sk.ev(g,null,'phase','Déploiement : rejoignez votre QG. Rien n''est encore capturable, mais les fiches de visite se débloquent déjà.');
  elsif p=1 then perform sk.ev(g,null,'phase','Acte I, la Conquête : les secteurs neutres sont à prendre. Les duels sont ouverts, le radar est allumé.');
  elsif p=2 then perform sk.ev(g,null,'phase','Acte II, la Guerre : les secteurs ennemis sont attaquables et les torpilles sont armées.');
  elsif p=3 then perform sk.ev(g,null,'phase','Acte III, la Tempête : seuls les secteurs du cœur comptent, à revenu double. Les scores sont masqués.');
  elsif p=4 then
    update sk.players set ko_until=null where game=g;
    if (select praline from sk.games where id=g) is not null then
      select q.team into t from sk.players q join sk.games z on z.praline=q.id where z.id=g;
      if t.team is not null then perform sk.gain(t.team,100,0); perform sk.ev(g,null,'bonus',(select name from sk.teams where id=t.team)||' ont gardé la Praline d''or jusqu''au bout : +100.'); end if;
      update sk.games set praline=null where id=g;
    end if;
    for t in select * from sk.teams where game=g loop
      o := sk.objective(t.objective);
      select count(*)>=3 into ok from sk.holdings h where h.game=g and h.team=t.id and h.sector in (select jsonb_array_elements_text(o->'s'));
      update sk.teams set objective_done=ok where id=t.id;
      if ok then perform sk.gain(t.id,200,0); perform sk.ev(g,t.id,'bonus','Objectif secret rempli : '||(o->>'nom')||' (+200). Chut, les autres ne le savent pas.');
      else perform sk.ev(g,t.id,'info','Objectif secret manqué : '||(o->>'nom')||'.'); end if;
    end loop;
    perform sk.ev(g,null,'phase','Assaut final : tout le monde au Mont des Arts. Le maître du jeu lance la bataille quand les trois équipes sont là.');
  end if;
end $$;

-- ── La Praline d'or : qui la porte gagne 4 points par minute, mais tout le monde voit où il est ──
create or replace function sk.praline_drop(g uuid, la double precision default null, ln double precision default null) returns void language plpgsql set search_path='' as $$
declare s sk.sectors;
begin
  if exists(select 1 from sk.drops where game=g and claimed_by is null and expires_at>now() and reward ? 'praline') then return; end if;
  if la is null then select * into s from sk.sectors where inner_zone order by random() limit 1; la := s.lat+(random()-0.5)*0.0006; ln := s.lng+(random()-0.5)*0.0009; end if;
  update sk.games set praline=null, next_praline=1e9 where id=g;
  insert into sk.drops(game,lat,lng,label,reward,expires_at) values(g,la,ln,'La Praline d''or','{"praline":true}',now()+interval '90 minutes');
  perform sk.ev(g,null,'drop','La Praline d''or est sur la carte ! Qui la porte gagne 4 points par minute, mais tout le monde le voit. Un duel perdu, et elle change de poche.');
end $$;

-- ── Duels ───────────────────────────────────────────────────────────
-- Un défi est lancé avec un enjeu ; l'équipe défiée choisit l'arme : tir, reflexe, musique ou face (en vrai).
create or replace function sk.duel_go(did int, k text) returns void language plpgsql set search_path='' as $$
declare d sk.duels; s jsonb:='{}'; t int; n int; hp int; m jsonb:='{}'; dl timestamptz; go_ double precision; sg int;
begin
  select * into d from sk.duels where id=did for update;
  if k not in ('tir','reflexe','musique','face') then k:='tir'; end if;
  foreach t in array d.teams loop
    select count(*) into n from sk.players where team=t and id=any(d.players);
    if d.kind='final' then select least(7,4+count(*)/2)::int into hp from sk.holdings h join sk.sectors x on x.id=h.sector where h.game=d.game and h.team=t and x.inner_zone;
    else hp := case k when 'tir' then least(4,2+greatest(n,1)) when 'reflexe' then 3 when 'musique' then 2 else 1 end; end if;
    s := s||jsonb_build_object(t::text,jsonb_build_object('hp',hp,'max',hp,'ammo',case when k='tir' and d.kind='duel' and t=d.par then 1 else 0 end,'sh',0,'n',n,'ft',false,'fa',false));
  end loop;
  if k='tir' then dl := now()+interval '20 seconds';
  elsif k='reflexe' then go_ := extract(epoch from now())+8+random()*5; m := jsonb_build_object('go',go_); dl := to_timestamp(go_+4);
  elsif k='musique' then select id into sg from sk.songs order by random() limit 1; m := jsonb_build_object('song',sg,'vus',jsonb_build_array(sg),'ref',(select ref from sk.songs where id=sg)); dl := now()+interval '55 seconds';
  else m := jsonb_build_object('txt',(select txt from sk.faces order by random() limit 1)); dl := now()+interval '6 minutes'; end if;
  update sk.duels set status='live',type=k,st=s,meta=m,round=1,moves='{}',deadline=dl where id=did;
end $$;

create or replace function sk.duel_create(g uuid, k text, ts int[], pls int[], sec text, stk text, by_ int) returns int language plpgsql set search_path='' as $$
declare r int; begin
  insert into sk.duels(game,kind,teams,players,st,deadline,sector,stake,par,status) values(g,k,ts,pls,'{}',now()+interval '40 seconds',sec,coalesce(stk,'bourse'),by_,'defi') returning id into r;
  return r;
end $$;

create or replace function sk.duel_end(did int, w int) returns void language plpgsql set search_path='' as $$
declare d sk.duels; l int; loot numeric:=0; pts int; wn text; ln text; h sk.holdings; lead int; rk int[]; mins int:=5; extra text:=''; sid text; pw int;
begin
  select * into d from sk.duels where id=did;
  select name into wn from sk.teams where id=w;
  if d.kind='final' then
    rk := d.ranking||w;
    update sk.duels set status='done',winner=w,ranking=rk,done_at=now() where id=did;
    perform sk.gain(w,300,0); perform sk.stat(w,'finale');
    if array_length(rk,1)>=2 then perform sk.gain(rk[array_length(rk,1)-1],120,0); end if;
    perform sk.ev(d.game,null,'duel',wn||' remportent l''assaut final (+300) !'); return;
  end if;
  l := case when d.teams[1]=w then d.teams[2] else d.teams[1] end;
  select name into ln from sk.teams where id=l;
  select id into lead from sk.teams where game=d.game order by score desc limit 1;
  pts := case when (select bounty from sk.teams where id=l) then 120 when lead=l then 90 else 60 end;
  if d.stake='double' then pts := pts*2; mins := 8; extra := ' Quitte ou double !';
  elsif d.stake='secteur' then
    select z.sector into sid from sk.holdings z join sk.sectors x on x.id=z.sector where z.game=d.game and z.team=l and x.hq_idx is null
      order by (z.sector=d.sector) desc, (select min(sk.dist(p.lat,p.lng,x.lat,x.lng)) from sk.players p where p.id=any(d.players) and p.lat is not null) limit 1;
    if sid is not null then perform sk.set_owner(d.game,sid,w,1); perform sk.stat(w,'vols'); extra := ' '||(select name from sk.sectors where id=sid)||' change de mains !'; end if;
  else select least(credits,greatest(15,credits*0.4)) into loot from sk.teams where id=l; extra := ' '||round(loot)||' crédits volés.'; end if;
  update sk.duels set status='done',winner=w,done_at=now(),meta=meta||jsonb_build_object('pts',pts,'extra',trim(extra)) where id=did;
  perform sk.gain(w,pts,loot); if loot>0 then perform sk.gain(l,0,-loot); end if;
  update sk.teams set bounty=false where id=l;
  update sk.players set ko_until=now()+make_interval(mins=>mins) where team=l and id=any(d.players);
  perform sk.stat(w,'duels'); perform sk.stat(l,'defaites');
  perform sk.set_cd(d.game,'duel:'||least(w,l)||':'||greatest(w,l),300);
  if (select praline from sk.games where id=d.game)=any(d.players) and (select q.team from sk.players q join sk.games z on z.praline=q.id where z.id=d.game)=l then
    select id into pw from sk.players where team=w and id=any(d.players) order by random() limit 1;
    if pw is not null then update sk.games set praline=pw where id=d.game; extra := extra||' La Praline d''or change de poche !'; end if;
  end if;
  perform sk.ev(d.game,null,'duel',wn||' battent '||sk.les(ln)||' en duel : +'||pts||' points.'||extra);
end $$;

-- Manche perdue dans un duel réflexe ou musical, puis manche suivante ou fin
create or replace function sk.duel_round(did int, perdant int, info jsonb) returns void language plpgsql set search_path='' as $$
declare d sk.duels; s jsonb; w int; go_ double precision; sg int; m jsonb; dl timestamptz; t int;
begin
  select * into d from sk.duels where id=did; s := d.st; m := d.meta;
  if perdant is not null then s := jsonb_set(s,array[perdant::text,'hp'],to_jsonb((s->perdant::text->>'hp')::int-1)); end if;
  foreach t in array d.teams loop s := jsonb_set(jsonb_set(s,array[t::text,'ft'],'false'),array[t::text,'fa'],'false'); end loop;
  update sk.duels set st=s, log=log||jsonb_build_array(info||jsonb_build_object('r',d.round,'perdant',perdant,'st',s)) where id=did;
  if perdant is not null and (s->perdant::text->>'hp')::int<=0 then perform sk.duel_end(did,case when d.teams[1]=perdant then d.teams[2] else d.teams[1] end); return; end if;
  if d.round>=9 then select x into w from unnest(d.teams) x order by (s->x::text->>'hp')::int desc,random() limit 1; perform sk.duel_end(did,w); return; end if;
  if d.type='reflexe' then go_ := extract(epoch from now())+5+random()*5; m := m||jsonb_build_object('go',go_); dl := to_timestamp(go_+4);
  else select id into sg from sk.songs o where not m->'vus' @> to_jsonb(o.id) order by random() limit 1; m := m||jsonb_build_object('song',sg,'ref',(select ref from sk.songs where id=sg),'vus',(m->'vus')||to_jsonb(sg)); dl := now()+interval '55 seconds'; end if;
  update sk.duels set round=round+1,moves='{}',meta=m,deadline=dl where id=did;
end $$;

create or replace function sk.duel_resolve(did int) returns void language plpgsql set search_path='' as $$
declare d sk.duels; t int; u int; m text; tg int; s jsonb; dmg jsonb:='{}'; mv jsonb:='{}'; alive int[]:='{}'; left_ int[]:='{}'; dead int[]:='{}'; n int; w int; a int; b int; x1 int; x2 int;
begin
  select * into d from sk.duels where id=did for update;
  if d.status='defi' then perform sk.duel_go(did,(array['tir','reflexe','musique'])[1+floor(random()*3)::int]); return; end if;
  if d.status<>'live' then return; end if;
  s := d.st; a := d.teams[1]; b := d.teams[2];
  if d.type='reflexe' then
    x1 := coalesce((d.moves->a::text->>'ms')::int,9000); x2 := coalesce((d.moves->b::text->>'ms')::int,9000);
    if x1<0 then x1:=99999; end if; if x2<0 then x2:=99999; end if;
    perform sk.duel_round(did,case when x1=x2 then null when x1<x2 then b else a end,jsonb_build_object('ms',jsonb_build_object(a::text,x1,b::text,x2))); return;
  elsif d.type='musique' then
    x1 := (s->a::text->>'ft')::boolean::int+(s->a::text->>'fa')::boolean::int; x2 := (s->b::text->>'ft')::boolean::int+(s->b::text->>'fa')::boolean::int;
    perform sk.duel_round(did,case when x1=x2 then null when x1>x2 then b else a end,jsonb_build_object('c',sk.song_name((d.meta->>'song')::int),'nb',jsonb_build_object(a::text,x1,b::text,x2))); return;
  elsif d.type='face' then
    if not coalesce((d.meta->>'arbitre')::boolean,false) then
      update sk.duels set meta=meta||'{"arbitre":true}', deadline=now()+interval '20 minutes' where id=did;
      perform sk.ev(d.game,null,'alerte','Duel à arbitrer : '||(select string_agg(name,' contre ') from sk.teams where id=any(d.teams))||'. Désignez le vainqueur.',true);
    else perform sk.duel_end(did,d.teams[1+floor(random()*2)::int]); end if; return;
  end if;
  foreach t in array d.teams loop if (s->t::text->>'hp')::int>0 then alive := alive||t; end if; dmg := dmg||jsonb_build_object(t::text,0); end loop;
  foreach t in array d.teams loop
    m := coalesce(d.moves->t::text->>'m', case when t=any(alive) then 'R' else '-' end);
    tg := (d.moves->t::text->>'t')::int;
    if t=any(alive) then
      if m not in ('R','S','F','B') then m:='R'; end if;
      if m='F' and (s->t::text->>'ammo')::int<1 then m:='R'; end if;
      if m='B' and (s->t::text->>'ammo')::int<3 then m:='R'; end if;
      if m='S' and (s->t::text->>'sh')::int>=2 then m:='R'; end if;
      if m in ('F','B') and (tg is null or tg=t or not tg=any(alive)) then select x into tg from unnest(alive) x where x<>t order by random() limit 1; end if;
    else
      if m<>'G' or d.round%2=1 then m:='-'; end if;
      if m='G' and (tg is null or not tg=any(alive)) then m:='-'; end if;
    end if;
    if m not in ('F','B','G') then tg:=null; end if;
    mv := mv||jsonb_build_object(t::text,jsonb_build_object('m',m,'t',tg));
  end loop;
  foreach t in array alive loop
    m := mv->t::text->>'m'; tg := (mv->t::text->>'t')::int;
    if m='F' and (mv->tg::text->>'m')<>'S' then dmg := jsonb_set(dmg,array[tg::text],to_jsonb((dmg->>tg::text)::int+1)); end if;
    if m='B' then dmg := jsonb_set(dmg,array[tg::text],to_jsonb((dmg->>tg::text)::int+2)); end if;
  end loop;
  foreach t in array d.teams loop
    m := mv->t::text->>'m';
    if m='R' then s := jsonb_set(s,array[t::text,'ammo'],to_jsonb(least(5,(s->t::text->>'ammo')::int+1)));
    elsif m='F' then s := jsonb_set(s,array[t::text,'ammo'],to_jsonb((s->t::text->>'ammo')::int-1));
    elsif m='B' then s := jsonb_set(s,array[t::text,'ammo'],to_jsonb((s->t::text->>'ammo')::int-3));
    elsif m='G' then u := (mv->t::text->>'t')::int; s := jsonb_set(s,array[u::text,'ammo'],to_jsonb(least(5,(s->u::text->>'ammo')::int+1))); end if;
    s := jsonb_set(s,array[t::text,'sh'],to_jsonb(case when m='S' then (s->t::text->>'sh')::int+1 else 0 end));
    s := jsonb_set(s,array[t::text,'hp'],to_jsonb(greatest(0,(s->t::text->>'hp')::int-(dmg->>t::text)::int)));
  end loop;
  foreach t in array alive loop if (s->t::text->>'hp')::int>0 then left_:=left_||t; else dead:=dead||t; end if; end loop;
  n := coalesce(array_length(left_,1),0);
  if n=0 then foreach t in array dead loop s := jsonb_set(jsonb_set(s,array[t::text,'hp'],'1'),array[t::text,'ammo'],'0'); end loop; left_:=dead; dead:='{}'; n:=array_length(left_,1); end if;
  d.ranking := d.ranking||dead;
  if n>1 and d.round>=(case when d.kind='final' then 30 else 16 end) then
    select x into w from unnest(left_) x order by (s->x::text->>'hp')::int desc,(s->x::text->>'ammo')::int desc,random() limit 1;
    select d.ranking||array_agg(x order by (s->x::text->>'hp')::int,(s->x::text->>'ammo')::int) into d.ranking from unnest(left_) x where x<>w;
  elsif n=1 then w := left_[1]; end if;
  update sk.duels set st=s, log=log||jsonb_build_array(jsonb_build_object('r',d.round,'mv',mv,'dmg',dmg,'st',s)), ranking=d.ranking, round=round+1, moves='{}', deadline=now()+interval '12 seconds' where id=did;
  if w is not null then perform sk.duel_end(did,w); end if;
end $$;

-- Un coup, joué par un humain ou un adversaire d'entraînement. Renvoie une erreur, ou null.
create or replace function sk.duel_move(d sk.duels, t int, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare k text := p->>'m'; al int; n int; v int; sg sk.songs; ft boolean; fa boolean; o int; mv jsonb;
begin
  if d.status<>'live' then return '{"error":"Duel terminé."}'; end if;
  if d.type<>'face' and (p->>'round')::int is distinct from d.round then return '{"error":"Manche déjà jouée."}'; end if;
  if d.type='reflexe' then
    v := coalesce((p->>'ms')::int,-1); if v<90 or v>3900 then v := -1; end if;
    if d.moves ? t::text and ((d.moves->t::text->>'ms')::int<0 or v<0 or v>=(d.moves->t::text->>'ms')::int) then return '{"ok":true}'; end if;
    mv := d.moves||jsonb_build_object(t::text,jsonb_build_object('ms',v)); update sk.duels set moves=mv where id=d.id;
    if (select count(*) from jsonb_object_keys(mv))>=2 and extract(epoch from now())>(d.meta->>'go')::float-0.2 then perform sk.duel_resolve(d.id); end if;
    return '{"ok":true}';
  elsif d.type='musique' then
    select * into sg from sk.songs where id=(d.meta->>'song')::int;
    ft := (d.st->t::text->>'ft')::boolean or sk.pareil(p->>'titre',sg.title,sg.at); fa := (d.st->t::text->>'fa')::boolean or sk.pareil(p->>'artiste',sg.artist,sg.aa);
    update sk.duels set st=jsonb_set(jsonb_set(st,array[t::text,'ft'],to_jsonb(ft)),array[t::text,'fa'],to_jsonb(fa)) where id=d.id;
    if ft and fa then perform sk.duel_resolve(d.id); end if;
    return jsonb_build_object('ok',true,'titre',ft,'artiste',fa);
  elsif d.type='face' then
    if k not in ('W','L') then return '{"error":"Réponse inconnue."}'; end if;
    mv := d.moves||jsonb_build_object(t::text,jsonb_build_object('m',k)); update sk.duels set moves=mv where id=d.id;
    o := case when d.teams[1]=t then d.teams[2] else d.teams[1] end;
    if mv ? o::text then
      if (mv->o::text->>'m')<>k then perform sk.duel_end(d.id,case when k='W' then t else o end);
      elsif not coalesce((d.meta->>'arbitre')::boolean,false) then perform sk.duel_resolve(d.id); end if;
    end if;
    return '{"ok":true}';
  end if;
  if k is null or k not in ('R','S','F','B','G') then return '{"error":"Coup inconnu."}'; end if;
  al := (d.st->t::text->>'ammo')::int;
  if (k='F' and al<1) or (k='B' and al<3) then return '{"error":"Pas assez de munitions."}'; end if;
  if k='S' and (d.st->t::text->>'sh')::int>=2 then return '{"error":"Bouclier en surchauffe : pas trois fois de suite."}'; end if;
  mv := d.moves||jsonb_build_object(t::text,jsonb_build_object('m',k,'t',(p->>'t')::int)); update sk.duels set moves=mv where id=d.id;
  select count(*) into n from unnest(d.teams) z where (d.st->z::text->>'hp')::int>0 and not mv ? z::text;
  if n=0 then perform sk.duel_resolve(d.id); end if;
  return '{"ok":true}';
end $$;

-- ── Adversaires d'entraînement (mode répétition seulement) ──────────
create or replace function sk.bots(g sk.games, dt double precision) returns void language plpgsql set search_path='' as $$
declare p record; s sk.sectors; dd double precision; f double precision; d sk.duels; r jsonb; sg sk.songs; k text; o text;
begin
  for p in select * from sk.players where game=g.id and bot loop
    if not sk.busy(p.id) then
      if p.cible is null then select id into p.cible from sk.sectors where inner_zone order by random() limit 1; update sk.players set cible=p.cible where id=p.id; end if;
      select * into s from sk.sectors where id=p.cible; dd := sk.dist(p.lat,p.lng,s.lat,s.lng);
      if dd<25 then
        if random()<0.12 and g.phase between 1 and 3 and s.hq_idx is null and sk.is_active(g,s) and not coalesce(p.ko_until>now(),false) and (select team from sk.holdings where game=g.id and sector=s.id) is null then
          perform sk.set_owner(g.id,s.id,p.team,1); perform sk.gain(p.team,20,15); perform sk.ev(g.id,null,'capture',(select name from sk.teams where id=p.team)||' prennent '||s.name||'.'); end if;
        if random()<0.1 then update sk.players set cible=(select id from sk.sectors where inner_zone and id<>p.cible order by random() limit 1) where id=p.id; end if;
        f := 0;
      else f := least(1,least(dt,10)*6/dd); end if;
      update sk.players set lat=p.lat+(s.lat-p.lat)*f, lng=p.lng+(s.lng-p.lng)*f, acc=8, pos_at=now(), seen=now() where id=p.id;
    else update sk.players set pos_at=now(),seen=now() where id=p.id; end if;
  end loop;
  for d in select * from sk.duels where game=g.id and status in ('defi','live') loop
    for p in select distinct on (team) * from sk.players where id=any(d.players) and bot and not exists(select 1 from sk.players h where h.id=any(d.players) and h.team=sk.players.team and not h.bot) loop
      select * into d from sk.duels where id=d.id; continue when d.status not in ('defi','live');
      if d.status='defi' then if p.team<>d.par and now()>d.at+interval '4 seconds' then perform sk.duel_go(d.id,(array['tir','reflexe','musique','face'])[1+floor(random()*4)::int]); end if; continue; end if;
      if d.type='reflexe' then if not d.moves ? p.team::text and extract(epoch from now())>(d.meta->>'go')::float then perform sk.duel_move(d,p.team,jsonb_build_object('round',d.round,'ms',case when random()<0.1 then -1 else 260+floor(random()*320)::int end)); end if;
      elsif d.type='musique' then if d.deadline-now()<interval '22 seconds' and not (d.st->p.team::text->>'ft')::boolean and random()<0.25 then select * into sg from sk.songs where id=(d.meta->>'song')::int; perform sk.duel_move(d,p.team,jsonb_build_object('round',d.round,'titre',sg.title,'artiste',case when random()<0.4 then sg.artist else '' end)); end if;
      elsif d.type='face' then select v->>'m' into o from jsonb_each(d.moves) z(kk,v) where kk<>p.team::text limit 1; if o is not null and not d.moves ? p.team::text then perform sk.duel_move(d,p.team,jsonb_build_object('m',case when o='W' then 'L' else 'W' end)); end if;
      elsif not d.moves ? p.team::text and (d.st->p.team::text->>'hp')::int>0 and random()<0.6 then
        k := case when (d.st->p.team::text->>'ammo')::int>=3 and random()<0.6 then 'B' when (d.st->p.team::text->>'ammo')::int>=1 and random()<0.55 then 'F' when (d.st->p.team::text->>'sh')::int<2 and random()<0.4 then 'S' else 'R' end;
        perform sk.duel_move(d,p.team,jsonb_build_object('round',d.round,'m',k)); end if;
    end loop;
  end loop;
end $$;

-- ── Blind test général ──────────────────────────────────────────────
create or replace function sk.blind_start(g uuid) returns void language plpgsql set search_path='' as $$
declare z int;
begin
  if exists(select 1 from sk.blind where game=g and closed_at is null) then return; end if;
  select id into z from sk.songs o where not exists(select 1 from sk.blind b where b.game=g and b.song=o.id) order by random() limit 1;
  insert into sk.blind(game,song,until) values(g,z,now()+interval '3 minutes');
  perform sk.ev(g,null,'defi','Blind test général ! 3 minutes pour écrire le titre et l''artiste : +20 chacun, et +20 pour la première équipe qui a les deux.');
end $$;
create or replace function sk.blind_close(b sk.blind) returns void language plpgsql set search_path='' as $$
begin update sk.blind set closed_at=now() where id=b.id; perform sk.ev(b.game,null,'info','Le blind test, c''était '||sk.song_name(b.song)||'.'); end $$;

-- ── Battement de cœur du jeu ────────────────────────────────────────
create or replace function sk.tick(gid uuid) returns void language plpgsql set search_path='' as $$
declare g sk.games; dt double precision; mult double precision; s record; d record; b sk.blind; pt int;
begin
  select * into g from sk.games where id=gid for update;
  if g.status='live' then
    dt := extract(epoch from now()-g.last_tick);
    if dt>0 then
      if g.phase between 1 and 3 then
        mult := case when g.phase=3 then 2 else 1 end * case when g.double_until>now() then 2 else 1 end;
        update sk.teams t set score=score+x.v*dt/60*mult, credits=credits+x.c*dt/60
        from (select zh.team, sum(zh.level)::float v, count(*)*0.4 c from sk.holdings zh join sk.sectors zs on zs.id=zh.sector
              where zh.game=gid and zh.team is not null and sk.is_active(g,zs) group by zh.team) x where t.id=x.team;
        if g.praline is not null then select team into pt from sk.players where id=g.praline; if pt is null then update sk.games set praline=null,next_praline=0 where id=gid; else perform sk.gain(pt,(4*dt/60)::numeric,0); end if; end if;
        if g.autopilot and g.clock+dt>=g.next_drop then
          select * into s from sk.sectors where hq_idx is null and (g.phase<3 or inner_zone) order by random() limit 1;
          insert into sk.drops(game,lat,lng,label,reward,expires_at) values(gid,s.lat+(random()-0.5)*0.0009,s.lng+(random()-0.5)*0.0014,'Caisse de ravitaillement',
            (array['{"credits":60}','{"credits":30,"item":"sonar"}','{"credits":20,"item":"mine"}','{"item":"torpille"}','{"credits":30,"item":"fumigene"}'])[1+floor(random()*5)::int]::jsonb, now()+interval '15 minutes');
          perform sk.ev(gid,null,'drop','Ravitaillement largué près de '||s.name||'. Premier arrivé, premier servi (15 min).');
          update sk.games set next_drop=clock+1200 where id=gid;
        end if;
        if g.autopilot and g.clock+dt>=g.next_blind then perform sk.blind_start(gid); update sk.games set next_blind=clock+2400 where id=gid; end if;
        if g.autopilot and g.praline is null and g.clock+dt>=g.next_praline then perform sk.praline_drop(gid); end if;
      end if;
      update sk.games set clock=clock+dt, phase_left=greatest(0,phase_left-dt) where id=gid;
      if g.phase_left-dt<=0 and g.phase<4 then perform sk.enter_phase(gid,g.phase+1); end if;
      if g.sandbox then perform sk.bots(g,dt); end if;
      -- zones de présence approximatives, redessinées chaque minute
      update sk.players set zlat=lat+(random()-0.5)*0.0026, zlng=lng+(random()-0.5)*0.0040, zat=now() where game=gid and team is not null and pos_at>now()-interval '3 minutes' and (zat is null or zat<now()-interval '60 seconds');
    end if;
  end if;
  update sk.games set last_tick=now() where id=gid;
  for b in select * from sk.blind where game=gid and closed_at is null and until<now() loop perform sk.blind_close(b); end loop;
  for d in select id,deadline from sk.duels where game=gid and status in ('defi','live') loop if d.deadline<now() then perform sk.duel_resolve(d.id); end if; end loop;
end $$;

-- ── Parties ─────────────────────────────────────────────────────────
create or replace function sk.reset_game(gid uuid) returns void language plpgsql set search_path='' as $$
declare o text[]; t record; i int:=1;
begin
  delete from sk.missions where game=gid; delete from sk.photos where game=gid; delete from sk.visits where game=gid;
  delete from sk.events where game=gid; delete from sk.drops where game=gid; delete from sk.duels where game=gid;
  delete from sk.cooldowns where game=gid; delete from sk.challenges where game=gid; delete from sk.chat where game=gid; delete from sk.blind where game=gid;
  delete from sk.tracks where game=gid; delete from sk.captures where game=gid; delete from sk.holdings where game=gid; delete from sk.msgs where game=gid;
  delete from sk.players where game=gid and bot;
  insert into sk.holdings(game,sector,team,level) select gid,s.id,t2.id,case when t2.id is null then 0 else 1 end
    from sk.sectors s left join sk.teams t2 on t2.game=gid and t2.hq=s.id;
  select array_agg(x order by random()) into o from unnest(array['hauteurs','ventre','secrets']) x;
  for t in select * from sk.teams where game=gid order by idx loop
    update sk.teams set score=0,credits=60,inv='{"fumigene":1}',jam_until=null,sonar_until=null,objective=o[i],
      objective_done=null,bounty=false,gage=null,riddle=null,intel_at=null,stats='{}' where id=t.id; i:=i+1;
  end loop;
  update sk.players set ko_until=null,zlat=null,zlng=null,zat=null,lat=null,lng=null,pos_at=null where game=gid;
  update sk.games set status='lobby',phase=0,phase_left=plan[1]*60,clock=0,last_tick=now(),started_at=null,ended_at=null,
    next_drop=1500,next_blind=2400,next_praline=1800,praline=null,double_until=null,hide_scores=false where id=gid;
end $$;

create or replace function sk.new_game() returns jsonb language plpgsql set search_path='' as $$
declare gid uuid; r jsonb;
begin
  insert into sk.games default values returning id into gid;
  insert into sk.teams(game,idx,name,color,shape,code,hq) values
   (gid,0,'Les Zinnekes','#E03A2F','triangle','Z'||sk.code(5),'sainte-catherine'),
   (gid,1,'Les Iris','#F2B400','cercle','I'||sk.code(5),'congres'),
   (gid,2,'Les Géants','#0A9B6B','carre','G'||sk.code(5),'poelaert');
  insert into sk.players(game,role,name,token) values(gid,'gm','Maître du jeu',replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''));
  perform sk.reset_game(gid);
  select jsonb_build_object('gm',(select token from sk.players where game=gid and role='gm'),'codes',(select jsonb_object_agg(name,code) from sk.teams where game=gid)) into r;
  return r;
end $$;

-- ── Renseignements de l'informateur ─────────────────────────────────
create or replace function sk.make_intel(t int) returns text language plpgsql set search_path='' as $$
declare g uuid; o text[]:='{}'; x record;
begin
  select game into g from sk.teams where id=t;
  for x in select s.name s,e.name e from sk.holdings h join sk.sectors s on s.id=h.sector join sk.teams e on e.id=h.mine_team where h.game=g and h.mine_team<>t loop
    o := o||(x.e||' ont posé une mine : '||x.s||'.'); end loop;
  for x in select e.name e, sk.objective(e.objective) ob, round(e.credits) c, e.inv from sk.teams e where e.game=g and e.id<>t loop
    o := o||(x.e||' visent en secret « '||(x.ob->>'nom')||' ». '||(x.ob->>'txt'));
    o := o||(x.e||' ont '||x.c||' crédits'||coalesce(' et dans leur sac : '||nullif((select string_agg(sk.item_name(key),', ') from jsonb_each_text(x.inv) where value::int>0),''),' et un sac vide')||'.');
  end loop;
  for x in select a.name a,b.name b,m.genre from sk.msgs m join sk.teams a on a.id=m.de join sk.teams b on b.id=m.vers where m.game=g and m.de<>t and m.vers<>t and m.etat='ok' loop
    o := o||(x.a||' et '||sk.les(x.b)||' se sont mis d''accord dans votre dos.'); end loop;
  return o[1+floor(random()*array_length(o,1))::int];
end $$;

create or replace function sk.informer_local(t sk.teams, m text) returns text language plpgsql set search_path='' as $$
declare r sk.riddles; ok boolean; i text; n text;
begin
  if t.intel_at>now()-interval '20 minutes' then
    return 'Doucement, fieu. Je t''ai déjà donné quelque chose. Reviens dans '||ceil(extract(epoch from t.intel_at+interval '20 minutes'-now())/60)||' minutes, les murs ont des oreilles.';
  end if;
  if t.riddle is null then
    select * into r from sk.riddles order by random() limit 1;
    update sk.teams set riddle=r.id where id=t.id;
    return 'Un tuyau, ça se mérite. Prouve que tu connais ma ville. '||r.q;
  end if;
  select * into r from sk.riddles where id=t.riddle; n := sk.norm(m);
  select bool_or(n like '%'||a||'%') into ok from unnest(r.a) a;
  if ok then
    i := sk.make_intel(t.id);
    update sk.teams set riddle=null,intel_at=now() where id=t.id; perform sk.stat(t.id,'tuyaux');
    return 'Pas mal, on dirait que tu as lu les plaques. Alors écoute : '||i||' Tu ne tiens pas ça de moi.';
  end if;
  return (array['Non, peï. Relis tes fiches de visite. ','Raté. Un touriste aurait trouvé, hein. ','Presque… non, en fait pas du tout. '])[1+floor(random()*3)::int]||r.q;
end $$;

-- ── Malédictions ────────────────────────────────────────────────────
create or replace function sk.curse(t int, par text) returns text language plpgsql set search_path='' as $$
declare x sk.teams; z sk.gages; begin
  select * into x from sk.teams where id=t for update;
  if (x.gage->>'until')::float>extract(epoch from now()) then return 'Cette équipe est déjà maudite.'; end if;
  if sk.cd(x.game,'gage:'||t) is not null then return 'Cette équipe sort à peine d''une malédiction, laissez-la souffler.'; end if;
  select * into z from sk.gages o where not exists(select 1 from sk.photos f where f.game=x.game and f.defi='Malédiction : '||o.txt) order by random() limit 1;
  if not found then select * into z from sk.gages order by random() limit 1; end if;
  update sk.teams set gage=jsonb_build_object('media',z.media,'txt',z.txt,'par',par,'until',extract(epoch from now()+interval '10 minutes')) where id=t;
  perform sk.set_cd(x.game,'gage:'||t,1500);
  perform sk.ev(x.game,t,'alerte','Malédiction ! '||par||case when par like 'Les %' then ' vous ont jeté un sort' else ' vous a jeté un sort' end||' : plus aucune mission avant d''avoir relevé le gage.');
  return null;
end $$;

-- ── Missions ────────────────────────────────────────────────────────
create or replace function sk.boom(g uuid, me sk.players, s text) returns void language plpgsql set search_path='' as $$
declare o int; x sk.sectors; begin
  select mine_team into o from sk.holdings where game=g and sector=s; select * into x from sk.sectors where id=s;
  update sk.holdings set mine_team=null where game=g and sector=s;
  update sk.players set ko_until=now()+interval '4 minutes' where id=any(sk.around(me.team,x.lat,x.lng,90)) or id=me.id;
  update sk.teams set credits=greatest(0,credits-30) where id=me.team;
  perform sk.gain(o,30,15); perform sk.stat(o,'mines');
  perform sk.ev(g,null,'boom',(select name from sk.teams where id=me.team)||' sautent sur une mine ('||x.name||') : K.-O. pour 4 minutes.');
  if (select praline from sk.games where id=g)=me.id then update sk.games set praline=null where id=g; perform sk.praline_drop(g,x.lat,x.lng); end if;
end $$;

create or replace function sk.apply_mission(g uuid, t int, s text, duo boolean) returns text language plpgsql set search_path='' as $$
declare h sk.holdings; tn text; sn text; old text;
begin
  select * into h from sk.holdings where game=g and sector=s for update;
  select name into tn from sk.teams where id=t; select name into sn from sk.sectors where id=s;
  if h.team is null then
    perform sk.set_owner(g,s,t,case when duo then 2 else 1 end); perform sk.gain(t,20,15); perform sk.stat(t,'captures');
    perform sk.ev(g,null,'capture',tn||' prennent '||sn||case when duo then ' en force (niveau 2).' else '.' end); return 'capture';
  elsif h.team=t then
    if h.level>=3 then return 'max'; end if;
    perform sk.set_owner(g,s,t,h.level+1); perform sk.gain(t,15,10); perform sk.stat(t,'renforts');
    perform sk.ev(g,t,'info',sn||' passe au niveau '||(h.level+1)||'.'); return 'renfort';
  else
    if h.shield_until>now() then return 'bouclier'; end if;
    select name into old from sk.teams where id=h.team;
    if h.level>1 then
      perform sk.set_owner(g,s,h.team,h.level-1); perform sk.gain(t,15,10);
      perform sk.ev(g,null,'info',tn||' ébranlent un secteur '||sk.des(old)||' : '||sn||' tombe au niveau '||(h.level-1)||'.'); return 'ebranle';
    end if;
    perform sk.set_owner(g,s,t,1); perform sk.gain(t,45,20); perform sk.stat(t,'vols');
    perform sk.ev(g,null,'capture',tn||' volent '||sn||' '||sk.aux(old)||' !'); return 'vol';
  end if;
end $$;

create or replace function sk.blocked(g sk.games, me sk.players, sid text) returns text language plpgsql stable set search_path='' as $$
declare s sk.sectors; h sk.holdings;
begin
  select * into s from sk.sectors where id=sid; if not found then return 'Secteur inconnu.'; end if;
  select * into h from sk.holdings where game=g.id and sector=sid;
  if g.status<>'live' then return 'La partie n''est pas en cours.'; end if;
  if g.phase=0 then return 'Les captures ouvrent à l''Acte I.'; end if;
  if g.phase=4 then return 'Plus de captures : rendez-vous au Mont des Arts.'; end if;
  if not sk.is_active(g,s) then return 'Secteur pris dans la tempête.'; end if;
  if me.ko_until>now() then return 'Vous êtes K.-O.'; end if;
  if sk.busy(me.id) then return 'Vous êtes en duel.'; end if;
  if not sk.pnear(me.id,s.lat,s.lng,90) then return 'Rapprochez-vous : il faut être à moins de 90 m.'; end if;
  if s.hq_idx is not null then return case when h.team=me.team then 'Votre QG est déjà imprenable.' else 'Un QG est imprenable.' end; end if;
  if h.team is not null and h.team<>me.team then
    if g.phase<2 then return 'Les attaques ouvrent à l''Acte II.'; end if;
    if h.shield_until>now() then return 'Secteur sous bouclier.'; end if;
    if cardinality(sk.around(h.team,s.lat,s.lng,60))>0 then return 'Défenseurs sur place : battez-les en duel d''abord.'; end if;
  end if;
  if h.team=me.team and h.level>=3 then return 'Niveau maximum atteint.'; end if;
  return null;
end $$;

-- ── API : rejoindre ─────────────────────────────────────────────────
create or replace function public.sk_join(p_code text, p_name text) returns jsonb language plpgsql security definer set search_path='' as $$
declare t sk.teams; nm text; tok text;
begin
  nm := left(trim(regexp_replace(coalesce(p_name,''),'[<>]','','g')),20);
  select * into t from sk.teams where code=upper(trim(p_code));
  if not found then perform pg_sleep(0.4); return jsonb_build_object('error','Code d''équipe inconnu.'); end if;
  if nm='' then return jsonb_build_object('error','Il faut un prénom.'); end if;
  select token into tok from sk.players where team=t.id and lower(name)=lower(nm) and not bot;
  if tok is null then
    if (select count(*) from sk.players where team=t.id and not bot)>=6 then return jsonb_build_object('error','Équipe complète.'); end if;
    tok := replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
    delete from sk.players where team=t.id and bot;
    insert into sk.players(game,team,role,name,token) values(t.game,t.id,'player',nm,tok);
    perform sk.ev(t.game,null,'info',nm||' rejoint '||sk.les(t.name)||'.');
  end if;
  return jsonb_build_object('token',tok,'team',t.name);
end $$;

-- ── API : synchroniser ──────────────────────────────────────────────
create or replace function public.sk_sync(p_token text, p_since bigint default 0, p_lat double precision default null, p_lng double precision default null, p_acc double precision default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me sk.players; g sk.games; t sk.teams; isgm boolean; x record; res jsonb; ended boolean; mx bigint; ouvert boolean; pr sk.players;
begin
  select * into me from sk.players where token=p_token;
  if not found then return jsonb_build_object('error','session'); end if;
  isgm := me.role='gm';
  if p_lat between 40 and 60 and p_lng between -10 and 20 then
    update sk.players set lat=p_lat,lng=p_lng,acc=least(coalesce(p_acc,20),500),pos_at=now(),seen=now() where id=me.id;
  else update sk.players set seen=now() where id=me.id; end if;
  perform sk.tick(me.game);
  select * into g from sk.games where id=me.game; select * into me from sk.players where id=me.id;
  ended := g.status='ended'; ouvert := g.status='live' and g.phase between 1 and 3;
  if g.praline is not null then select * into pr from sk.players where id=g.praline; end if;
  if not isgm then
    if p_lat is not null and g.status='live' then
      if not exists(select 1 from sk.tracks where team=me.team and at>now()-interval '25 seconds') then insert into sk.tracks(game,team,lat,lng) values(g.id,me.team,p_lat,p_lng); end if;
      for x in select s.* from sk.sectors s where sk.dist(p_lat,p_lng,s.lat,s.lng)<=90+least(coalesce(p_acc,20),50) and not exists(select 1 from sk.visits v where v.team=me.team and v.sector=s.id) loop
        insert into sk.visits(game,team,sector) values(g.id,me.team,x.id) on conflict do nothing;
        if found then perform sk.gain(me.team,5,3); perform sk.ev(g.id,me.team,'visite','Fiches de visite débloquées : '||x.name||' (+5).'); end if;
      end loop;
    end if;
    select * into t from sk.teams where id=me.team;
  end if;
  select coalesce(max(id),0) into mx from sk.events where game=g.id;
  res := jsonb_build_object('v',2,'now',extract(epoch from now()),'last',mx,
    'me',jsonb_build_object('id',me.id,'role',me.role,'name',me.name,'team',me.team,'ko',case when me.ko_until>now() then extract(epoch from me.ko_until) end,'praline',g.praline=me.id),
    'game',jsonb_build_object('status',g.status,'phase',g.phase,'left',round(g.phase_left),'clock',round(g.clock),'plan',to_jsonb(g.plan),
      'sandbox',g.sandbox,'autopilot',g.autopilot,'double',case when g.double_until>now() then extract(epoch from g.double_until) end,'hidden',g.hide_scores and not ended),
    'teams',(select jsonb_agg(jsonb_build_object('id',q.id,'name',q.name,'color',q.color,'shape',q.shape,'hq',q.hq,'bounty',q.bounty,
        'score',case when isgm or ended or not g.hide_scores then round(q.score) end,
        'n',(select count(*) from sk.holdings h where h.team=q.id),
        'ko',(select extract(epoch from max(z.ko_until)) from sk.players z where z.team=q.id and z.ko_until>now()))
        || case when isgm or q.id=me.team then jsonb_build_object('credits',floor(q.credits),'inv',q.inv,'obj',sk.objective(q.objective),
          'obj_done',q.objective_done,'jam',case when q.jam_until>now() then extract(epoch from q.jam_until) end,
          'sonar',case when q.sonar_until>now() then extract(epoch from q.sonar_until) end,'gage',case when (q.gage->>'until')::float>extract(epoch from now()) then q.gage end) else '{}'::jsonb end
        || case when isgm then jsonb_build_object('code',q.code) else '{}'::jsonb end order by q.idx) from sk.teams q where q.game=g.id),
    'sectors',(select jsonb_object_agg(h.sector,jsonb_build_object('t',h.team,'l',h.level,'a',sk.is_active(g,s),
        'sh',case when h.shield_until>now() then extract(epoch from h.shield_until) end,
        'm',case when isgm or h.mine_team=me.team then h.mine_team end)) from sk.holdings h join sk.sectors s on s.id=h.sector where h.game=g.id),
    'pos',(select coalesce(jsonb_agg(jsonb_build_object('n',p.name,'t',p.team,'id',p.id,'lat',p.lat,'lng',p.lng,'age',round(extract(epoch from now()-p.pos_at)),'ko',p.ko_until>now(),'pr',p.id=g.praline)),'[]')
        from sk.players p left join sk.teams q on q.id=p.team where p.game=g.id and p.id<>me.id and p.pos_at>now()-interval '10 minutes' and not ended
        and (isgm or p.team=me.team or p.id=g.praline or (t.sonar_until>now() and p.team is not null and not coalesce(q.jam_until>now(),false)))),
    'praline',case when pr.id is not null then jsonb_build_object('t',pr.team,'n',pr.name) end,
    'drops',(select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'lat',d.lat,'lng',d.lng,'label',d.label,'pr',d.reward ? 'praline','exp',extract(epoch from d.expires_at))),'[]') from sk.drops d where d.game=g.id and d.claimed_by is null and d.expires_at>now()),
    'challenge',(select jsonb_build_object('id',c.id,'title',c.title,'txt',c.txt,'pts',c.pts,'until',extract(epoch from c.until)) from sk.challenges c where c.game=g.id and not c.closed order by c.id desc limit 1),
    'blind',(select jsonb_build_object('id',b.id,'ref',z.ref,'until',extract(epoch from b.until),'mine',b.answers->(me.team::text),'n',(select count(*) from jsonb_object_keys(b.answers)),
        'c',case when b.closed_at is not null or isgm then sk.song_name(z.id) end,'done',b.closed_at is not null)
        from sk.blind b join sk.songs z on z.id=b.song where b.game=g.id and (b.closed_at is null or b.closed_at>now()-interval '15 seconds') order by b.id desc limit 1),
    'duel',(select jsonb_build_object('id',d.id,'kind',d.kind,'type',d.type,'stake',d.stake,'par',d.par,'teams',to_jsonb(d.teams),'st',d.st,'round',d.round,'deadline',extract(epoch from d.deadline),'status',d.status,'winner',d.winner,
        'meta',(d.meta-'song'-'vus')||case when isgm and d.type='musique' then jsonb_build_object('c',sk.song_name((d.meta->>'song')::int)) else '{}'::jsonb end,
        'ready',(select coalesce(jsonb_agg(k),'[]') from jsonb_object_keys(d.moves) k),'mine',d.moves->(me.team::text),'last',d.log->-1,
        'gens',(select jsonb_object_agg(z.team,z.n) from (select p.team,string_agg(p.name,' et ' order by p.id) n from sk.players p where p.id=any(d.players) group by p.team) z),
        'done',case when d.done_at is not null then extract(epoch from d.done_at) end)
        from sk.duels d where d.game=g.id and (isgm or d.kind='final' or me.id=any(d.players)) and (d.status in ('defi','live') or d.done_at>now()-interval '25 seconds') order by d.id desc limit 1),
    'msgs',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'de',m.de,'vers',m.vers,'mj',m.mj,'a',m.auteur,'x',m.txt,'g',m.genre,'c',m.credits,'e',m.etat,'at',extract(epoch from m.at)) order by m.id),'[]')
        from (select * from sk.msgs m where m.game=g.id and (isgm or m.de=me.team or m.vers=me.team or (m.vers is null and not m.mj)) order by m.id desc limit 80) m),
    'events',(select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'k',e.kind,'m',e.msg,'at',extract(epoch from e.at)) order by e.id),'[]')
        from (select * from sk.events e where e.game=g.id and e.id>p_since and (isgm or (not e.gm and (e.team is null or e.team=me.team))) order by e.id desc limit 40) e));
  if not isgm then
    res := res||jsonb_build_object(
      'visited',(select coalesce(jsonb_agg(sector),'[]') from sk.visits where team=t.id),
      'used',(select coalesce(jsonb_object_agg(sector,u),'{}') from (select sector,jsonb_build_object('photo',count(*) filter(where kind='photo' and status not in ('open','drop')),'quiz',count(*) filter(where kind='quiz' and status<>'open'),'music',count(*) filter(where kind='music' and status not in ('open','drop')),'defi',count(*) filter(where kind='defi' and status not in ('open','drop'))) u from sk.missions where team=t.id group by sector) z),
      'cds',(select coalesce(jsonb_object_agg(replace(key,':'||t.id||':',':'),extract(epoch from until)),'{}') from sk.cooldowns where game=g.id and until>now() and (key like 'hack:'||t.id||':%' or key like 'music:'||t.id||':%')),
      'freres',(select coalesce(jsonb_agg(p.id),'[]') from sk.players p where p.team=me.team and p.id<>me.id and me.lat is not null and p.pos_at>now()-interval '100 seconds' and sk.dist(p.lat,p.lng,me.lat,me.lng)<=120),
      -- zones floues des équipes ennemies
      'zones',case when ouvert then (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'t',p.team,'lat',round(p.zlat::numeric,5),'lng',round(p.zlng::numeric,5))),'[]') from sk.players p join sk.teams q on q.id=p.team
          where p.game=g.id and p.team<>me.team and p.zat>now()-interval '4 minutes' and not coalesce(q.jam_until>now(),false)) else '[]'::jsonb end,
      -- radar : l'ennemi le plus proche de moi, par équipe, à moins de 500 m
      'radar',case when ouvert and me.lat is not null then (select coalesce(jsonb_agg(jsonb_build_object('t',r.team,'d',greatest(50,ceil(r.dd/50)*50),'dir',sk.cap8(me.lat,me.lng,r.lat,r.lng)) order by r.dd),'[]') from
          (select distinct on (p.team) p.team,p.lat,p.lng,sk.dist(p.lat,p.lng,me.lat,me.lng) dd from sk.players p join sk.teams q on q.id=p.team where p.game=g.id and p.team<>me.team and p.pos_at>now()-interval '75 seconds'
            and not coalesce(p.ko_until>now(),false) and (p.id=g.praline or not coalesce(q.jam_until>now(),false)) order by p.team,dd) r where r.dd<500) else '[]'::jsonb end,
      'contacts',case when ouvert and not coalesce(me.ko_until>now(),false) and not sk.busy(me.id) and me.lat is not null then (select coalesce(jsonb_agg(q.id),'[]') from sk.teams q where q.game=g.id and q.id<>t.id
          and sk.cd(g.id,'duel:'||least(q.id,t.id)||':'||greatest(q.id,t.id)) is null
          and exists(select 1 from sk.players p where p.team=q.id and p.pos_at>now()-interval '75 seconds' and not coalesce(p.ko_until>now(),false) and not sk.busy(p.id) and sk.dist(p.lat,p.lng,me.lat,me.lng)<=110)) else '[]'::jsonb end);
  else
    res := res||jsonb_build_object(
      'players',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'n',p.name,'t',p.team,'bot',p.bot,'ko',p.ko_until>now(),'seen',round(extract(epoch from now()-p.seen)),'age',round(extract(epoch from now()-p.pos_at))) order by p.team,p.id),'[]') from sk.players p where p.game=g.id and p.role<>'gm'),
      'photos',(select coalesce(jsonb_agg(jsonb_build_object('id',f.id,'t',f.team,'s',f.sector,'n',f.n,'by',f.by_name,'media',f.media,'defi',f.defi,'at',extract(epoch from f.at)) order by f.id),'[]') from sk.photos f where f.game=g.id and f.status='pending'));
  end if;
  return res;
end $$;

-- ── API : actions des joueurs ───────────────────────────────────────
create or replace function public.sk_act(p_token text, p_action text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare zo sk.songs; df sk.defis; j jsonb; bl sk.blind; me sk.players; g sk.games; t sk.teams; o sk.teams; s sk.sectors; h sk.holdings; m sk.missions; d sk.duels; dr sk.drops; mg sk.msgs;
  why text; k text; n int; r text; lv int; c int; sid text; duo boolean; ft boolean; fa boolean; e1 int[]; e2 int[]; i int; ns int[]; bon boolean;
begin
  select * into me from sk.players where token=p_token and role='player';
  if not found then return jsonb_build_object('error','session'); end if;
  perform sk.tick(me.game);
  select * into g from sk.games where id=me.game; select * into t from sk.teams where id=me.team for update; select * into me from sk.players where id=me.id;
  sid := p->>'sector';

  if p_action='mission_start' then
    why := sk.blocked(g,me,sid); if why is not null then return jsonb_build_object('error',why); end if;
    if (t.gage->>'until')::float>extract(epoch from now()) then return jsonb_build_object('error','Vous êtes maudits : relevez le gage d''abord.'); end if;
    select * into h from sk.holdings where game=g.id and sector=sid;
    k := p->>'kind';
    if h.team is not null and h.team<>t.id and k not in ('hack','music','defi') then return jsonb_build_object('error','Pour attaquer : piratage, blind test ou défi de rue.'); end if;
    if h.mine_team is not null and h.mine_team<>t.id then perform sk.boom(g.id,me,sid); return jsonb_build_object('boom',true); end if;
    update sk.missions set status=case when kind in ('quiz','music') then 'fail' else 'drop' end where player=me.id and status='open';
    if exists(select 1 from sk.missions where team=t.id and sector=sid and status='open' and kind=k and at>now()-interval '4 minutes') then return jsonb_build_object('error','Votre coéquipier fait déjà cette mission ici.'); end if;
    if k='hack' then
      if sk.cd(g.id,'hack:'||t.id||':'||sid) is not null then return jsonb_build_object('error','Piratage en recharge sur ce secteur.'); end if;
      lv := case when h.team is null then 1 else 1+h.level end;
      insert into sk.missions(game,team,player,sector,kind,payload) values(g.id,t.id,me.id,sid,'hack',jsonb_build_object('jeu',(array['coffre','simon','fils'])[1+floor(random()*3)::int],'diff',least(lv,4))) returning * into m;
      return jsonb_build_object('id',m.id,'jeu',m.payload->>'jeu','diff',(m.payload->>'diff')::int);
    elsif k='quiz' then
      if (select count(*) from sk.missions where team=t.id and sector=sid and kind='quiz')>=2 then return jsonb_build_object('error','Plus de question ici.'); end if;
      select array_agg(z.n) into ns from (select z.n from sk.quiz z where z.sector=sid and not exists(select 1 from sk.missions w where w.team=t.id and w.sector=sid and w.kind='quiz' and w.payload->'n' @> to_jsonb(z.n)) order by random() limit 2) z;
      if coalesce(cardinality(ns),0)<2 then return jsonb_build_object('error','Plus de question ici.'); end if;
      j := '[]';
      foreach i in array ns loop
        j := j||jsonb_build_array((select jsonb_agg(x order by random()) from generate_series(0,3) x));
      end loop;
      insert into sk.missions(game,team,player,sector,kind,payload) values(g.id,t.id,me.id,sid,'quiz',jsonb_build_object('n',to_jsonb(ns),'ord',j)) returning * into m;
      return jsonb_build_object('id',m.id,'qs',(select jsonb_agg(jsonb_build_object('q',z.q,'c',(select jsonb_agg(z.choices->(y.value::int) order by y.ordinality) from jsonb_array_elements_text(j->(u.ordinality::int-1)) with ordinality y)) order by u.ordinality) from unnest(ns) with ordinality u(nn,ordinality) join sk.quiz z on z.sector=sid and z.n=u.nn));
    elsif k='photo' then
      select count(*) into n from sk.missions where team=t.id and sector=sid and kind='photo' and status not in ('open','drop');
      if n>=2 then return jsonb_build_object('error','Les deux photos sont déjà faites ici.'); end if;
      insert into sk.missions(game,team,player,sector,kind,n) values(g.id,t.id,me.id,sid,'photo',n) returning * into m;
      return jsonb_build_object('id',m.id,'n',n);
    elsif k='music' then
      if sk.cd(g.id,'music:'||t.id||':'||sid) is not null then return jsonb_build_object('error','Le DJ change de disque, patientez.'); end if;
      if (select count(*) from sk.missions where team=t.id and sector=sid and kind='music' and status not in ('open','drop'))>=3 then return jsonb_build_object('error','Plus de disque ici.'); end if;
      select * into zo from sk.songs z where not exists(select 1 from sk.missions w where w.team=t.id and w.kind='music' and w.n=z.id) order by random() limit 1;
      if not found then select * into zo from sk.songs order by random() limit 1; end if;
      insert into sk.missions(game,team,player,sector,kind,n,payload) values(g.id,t.id,me.id,sid,'music',zo.id,'{"t":false,"a":false,"e":0}') returning * into m;
      return jsonb_build_object('id',m.id,'ref',zo.ref,'reste',5);
    elsif k='defi' then
      if (select count(*) from sk.missions where team=t.id and sector=sid and kind='defi' and status not in ('open','drop'))>=2 then return jsonb_build_object('error','Deux défis maximum par lieu.'); end if;
      select * into df from sk.defis z where not exists(select 1 from sk.missions w where w.game=g.id and w.kind='defi' and w.n=z.id and (w.status<>'drop' or w.team=t.id)) order by random() limit 1;
      if not found then select * into df from sk.defis order by random() limit 1; end if;
      insert into sk.missions(game,team,player,sector,kind,n,payload) values(g.id,t.id,me.id,sid,'defi',df.id,jsonb_build_object('txt',df.txt)) returning * into m;
      return jsonb_build_object('id',m.id,'txt',df.txt,'media',df.media);
    end if;
    return jsonb_build_object('error','Mission inconnue.');

  elsif p_action='mission_finish' then
    select * into m from sk.missions where id=(p->>'id')::int and team=t.id and status='open' for update;
    if not found then return jsonb_build_object('error','Mission expirée.'); end if;
    why := sk.blocked(g,me,m.sector); if why is not null then return jsonb_build_object('error',why); end if;
    if m.kind='quiz' then
      bon := now()<m.at+interval '80 seconds';
      for i in 0..1 loop
        if (m.payload->'ord'->i->>coalesce((p->'answers'->>i)::int,9))::int is distinct from 0 then bon := false; end if;
      end loop;
      if not bon then
        update sk.missions set status='fail',done_at=now() where id=m.id; perform sk.stat(t.id,'quiz_rates');
        return jsonb_build_object('ok',false,'right',(select jsonb_agg(z.choices->>0 order by u.ordinality) from jsonb_array_elements_text(m.payload->'n') with ordinality u join sk.quiz z on z.sector=m.sector and z.n=u.value::int));
      end if;
      perform sk.stat(t.id,'quiz');
    elsif m.kind='hack' then
      if not coalesce((p->>'win')::boolean,false) then
        update sk.missions set status='fail',done_at=now() where id=m.id; perform sk.set_cd(g.id,'hack:'||t.id||':'||m.sector,90);
        return jsonb_build_object('ok',false);
      end if;
      if m.at>now()-interval '6 seconds' then return jsonb_build_object('error','Trop rapide pour être honnête.'); end if;
      perform sk.set_cd(g.id,'hack:'||t.id||':'||m.sector,240); perform sk.stat(t.id,'piratages');
    elsif m.kind='music' then
      select * into zo from sk.songs where id=m.n;
      ft := (m.payload->>'t')::boolean or sk.pareil(p->>'titre',zo.title,zo.at); fa := (m.payload->>'a')::boolean or sk.pareil(p->>'artiste',zo.artist,zo.aa); i := (m.payload->>'e')::int+1;
      if not (ft and fa) then
        if i>=5 or coalesce((p->>'abandon')::boolean,false) then
          update sk.missions set status='fail',done_at=now() where id=m.id; perform sk.set_cd(g.id,'music:'||t.id||':'||m.sector,60);
          return jsonb_build_object('ok',false,'fini',true,'titre',ft,'artiste',fa,'right',sk.song_name(zo.id));
        end if;
        update sk.missions set payload=jsonb_build_object('t',ft,'a',fa,'e',i) where id=m.id;
        return jsonb_build_object('ok',false,'titre',ft,'artiste',fa,'reste',5-i);
      end if;
      perform sk.set_cd(g.id,'music:'||t.id||':'||m.sector,60); perform sk.stat(t.id,'blind');
    elsif m.kind='defi' then
      k := p->>'media';
      if k='ext' then null;
      elsif k='photo' and p->>'data' like 'data:image/jpeg;base64,%' and length(p->>'data') between 1000 and 700000 then null;
      elsif k='video' and p->>'data' ~ '^data:video/(mp4|webm)[^,]{0,60};base64,' and length(p->>'data') between 1000 and 6000000 then null;
      else return jsonb_build_object('error','Fichier illisible ou trop lourd, réessayez.'); end if;
      insert into sk.photos(game,team,sector,mission,by_name,media,defi,data) values(g.id,t.id,m.sector,m.id,me.name,k,m.payload->>'txt',case when k<>'ext' then p->>'data' end);
      perform sk.ev(g.id,null,'photo','Défi à juger : '||t.name||', '||(select name from sk.sectors where id=m.sector)||'.',true);
      perform sk.stat(t.id,'defis_rue'); perform sk.gain(t.id,25,15);
    elsif m.kind='photo' then
      if coalesce(length(p->>'data'),0)<1000 or length(p->>'data')>700000 or p->>'data' not like 'data:image/jpeg;base64,%' then return jsonb_build_object('error','Photo illisible, réessayez.'); end if;
      insert into sk.photos(game,team,sector,mission,by_name,n,data) values(g.id,t.id,m.sector,m.id,me.name,m.n,p->>'data');
      perform sk.ev(g.id,null,'photo','Photo à juger : '||t.name||', '||(select name from sk.sectors where id=m.sector)||'.',true); perform sk.stat(t.id,'photos');
    end if;
    select * into s from sk.sectors where id=m.sector;
    duo := cardinality(sk.around(t.id,s.lat,s.lng,100))>=2;
    r := sk.apply_mission(g.id,t.id,m.sector,duo);
    update sk.missions set status='done',done_at=now(),effect=r where id=m.id;
    return jsonb_build_object('ok',true,'effect',r,'duo',duo)||case when m.kind='music' then jsonb_build_object('right',sk.song_name(m.n)) else '{}'::jsonb end;

  elsif p_action='buy' then
    k := p->>'item'; c := sk.price(k);
    if c is null then return jsonb_build_object('error','Objet inconnu.'); end if;
    if g.status<>'live' or g.phase=4 then return jsonb_build_object('error','Le marché est fermé.'); end if;
    if t.credits<c then return jsonb_build_object('error','Pas assez de crédits.'); end if;
    if coalesce((t.inv->>k)::int,0)>=3 then return jsonb_build_object('error','Trois maximum par objet.'); end if;
    update sk.teams set credits=credits-c, inv=jsonb_set(inv,array[k],to_jsonb(coalesce((inv->>k)::int,0)+1)) where id=t.id;
    return jsonb_build_object('ok',true);

  elsif p_action='use' then
    k := p->>'item';
    if coalesce((t.inv->>k)::int,0)<1 then return jsonb_build_object('error','Vous n''en avez pas.'); end if;
    if g.status<>'live' then return jsonb_build_object('error','La partie n''est pas en cours.'); end if;
    if k<>'trousse' and me.ko_until>now() then return jsonb_build_object('error','Vous êtes K.-O.'); end if;
    if k in ('mine','bouclier','torpille') then
      select * into s from sk.sectors where id=sid; select * into h from sk.holdings where game=g.id and sector=sid;
      if s.id is null then return jsonb_build_object('error','Choisissez un secteur.'); end if;
      if g.phase not between 1 and 3 then return jsonb_build_object('error','Pas pendant cette phase.'); end if;
    end if;
    if k='sonar' then
      update sk.teams set sonar_until=now()+interval '90 seconds' where id=t.id;
      for o in select * from sk.teams where game=g.id and id<>t.id loop perform sk.ev(g.id,o.id,'alerte',case when o.jam_until>now() then 'Un sonar vous cherche, votre brouilleur tient bon.' else 'Vous êtes repérés : un sonar ennemi voit votre position exacte pendant 90 secondes.' end); end loop;
    elsif k='brouilleur' then update sk.teams set jam_until=now()+interval '12 minutes' where id=t.id;
    elsif k='trousse' then
      if me.ko_until is null or me.ko_until<now() then return jsonb_build_object('error','Vous tenez debout.'); end if;
      update sk.players set ko_until=null where team=t.id;
    elsif k='mine' then
      if h.team is distinct from t.id or s.hq_idx is not null then return jsonb_build_object('error','Une mine se pose sur un secteur à vous, hors QG.'); end if;
      if not sk.pnear(me.id,s.lat,s.lng,90) then return jsonb_build_object('error','Il faut être sur place.'); end if;
      if h.mine_team is not null then return jsonb_build_object('error','Déjà miné.'); end if;
      update sk.holdings set mine_team=t.id where game=g.id and sector=sid;
    elsif k='bouclier' then
      if h.team is distinct from t.id then return jsonb_build_object('error','Le secteur doit être à vous.'); end if;
      if not sk.pnear(me.id,s.lat,s.lng,90) then return jsonb_build_object('error','Il faut être sur place.'); end if;
      update sk.holdings set shield_until=now()+interval '20 minutes' where game=g.id and sector=sid;
    elsif k='torpille' then
      if g.phase<2 then return jsonb_build_object('error','Les torpilles s''arment à l''Acte II.'); end if;
      if h.team is null or h.team=t.id or s.hq_idx is not null then return jsonb_build_object('error','Visez un secteur ennemi, hors QG.'); end if;
      if not sk.is_active(g,s) then return jsonb_build_object('error','Secteur pris dans la tempête.'); end if;
      if h.shield_until>now() then
        update sk.holdings set shield_until=null where game=g.id and sector=sid;
        perform sk.ev(g.id,null,'boom','Une torpille '||sk.des(t.name)||' brise un bouclier : '||s.name||'.');
      else
        perform sk.set_owner(g.id,sid,h.team,h.level-1);
        perform sk.ev(g.id,null,'boom','Torpille '||sk.des(t.name)||' sur '||s.name||case when h.level<=1 then ' : le secteur redevient neutre.' else ' : la garnison perd un niveau.' end);
      end if;
      perform sk.stat(t.id,'torpilles');
    elsif k='fumigene' then
      select * into d from sk.duels where game=g.id and status in ('defi','live') and kind='duel' and me.id=any(players) for update;
      if not found or d.round>2 or (d.type='face' and d.status='live') then return jsonb_build_object('error','Le fumigène s''utilise au tout début d''un duel.'); end if;
      update sk.duels set status='fled',done_at=now() where id=d.id;
      perform sk.set_cd(g.id,'duel:'||least(d.teams[1],d.teams[2])||':'||greatest(d.teams[1],d.teams[2]),240);
      perform sk.ev(g.id,null,'duel',t.name||' disparaissent dans un nuage de fumée. Duel annulé.');
    elsif k='malediction' then
      if g.phase not between 1 and 3 then return jsonb_build_object('error','Pas pendant cette phase.'); end if;
      select * into o from sk.teams where id=(p->>'team')::int and game=g.id and id<>t.id; if not found then return jsonb_build_object('error','Choisissez une équipe.'); end if;
      why := sk.curse(o.id,t.name); if why is not null then return jsonb_build_object('error',why); end if;
      perform sk.stat(t.id,'maledictions');
    else return jsonb_build_object('error','Objet inconnu.'); end if;
    update sk.teams set inv=jsonb_set(inv,array[k],to_jsonb((inv->>k)::int-1)) where id=t.id;
    return jsonb_build_object('ok',true);

  elsif p_action='gage' then
    if t.gage is null or (t.gage->>'until')::float<extract(epoch from now()) then return jsonb_build_object('error','Plus de malédiction en cours.'); end if;
    k := p->>'media';
    if not (k='ext' or (k='photo' and p->>'data' like 'data:image/jpeg;base64,%' and length(p->>'data') between 1000 and 700000) or (k='video' and p->>'data' ~ '^data:video/(mp4|webm)[^,]{0,60};base64,' and length(p->>'data') between 1000 and 6000000)) then return jsonb_build_object('error','Fichier illisible ou trop lourd, réessayez.'); end if;
    select x.id into sid from sk.sectors x order by sk.dist(coalesce(me.lat,50.8467),coalesce(me.lng,4.3525),x.lat,x.lng) limit 1;
    insert into sk.photos(game,team,sector,by_name,media,defi,data) values(g.id,t.id,sid,me.name,k,'Malédiction : '||(t.gage->>'txt'),case when k<>'ext' then p->>'data' end);
    update sk.teams set gage=null where id=t.id; perform sk.gain(t.id,10,0);
    perform sk.ev(g.id,null,'photo','Gage à juger : '||t.name||'.',true); perform sk.ev(g.id,null,'info',t.name||' ont brisé leur malédiction.');
    return jsonb_build_object('ok',true);

  elsif p_action='msg' then
    r := left(trim(regexp_replace(coalesce(p->>'txt',''),'[<>]','','g')),300); k := coalesce(p->>'genre','msg'); c := coalesce((p->>'credits')::int,0);
    if k not in ('msg','don','offre','demande','treve') then return jsonb_build_object('error','Message inconnu.'); end if;
    if k in ('msg','demande','offre') and r='' then return jsonb_build_object('error','Écrivez quelque chose.'); end if;
    if k in ('don','offre','demande') and c<5 then return jsonb_build_object('error','Montant minimum : 5 crédits.'); end if;
    if (select count(*) from sk.msgs where de=t.id and at>now()-interval '1 minute')>=12 then return jsonb_build_object('error','Doucement sur les messages.'); end if;
    if coalesce((p->>'mj')::boolean,false) then
      insert into sk.msgs(game,de,mj,auteur,txt) values(g.id,t.id,true,me.name,r);
      perform sk.ev(g.id,null,'alerte',me.name||' ('||t.name||') : '||r,true); return jsonb_build_object('ok',true);
    end if;
    if p->>'vers' is null then
      if k<>'msg' then return jsonb_build_object('error','Une offre s''adresse à une seule équipe.'); end if;
      insert into sk.msgs(game,de,auteur,txt) values(g.id,t.id,me.name,r);
      for o in select * from sk.teams where game=g.id and id<>t.id loop perform sk.ev(g.id,o.id,'msg',t.name||' à tous : '||r); end loop;
      return jsonb_build_object('ok',true);
    end if;
    select * into o from sk.teams where id=(p->>'vers')::int and game=g.id and id<>t.id; if not found then return jsonb_build_object('error','Équipe inconnue.'); end if;
    if k in ('don','offre') and c>t.credits then return jsonb_build_object('error','Vous n''avez pas cette somme.'); end if;
    insert into sk.msgs(game,de,vers,auteur,txt,genre,credits,etat) values(g.id,t.id,o.id,me.name,r,k,case when k in ('msg','treve') then 0 else c end,case when k in ('offre','demande','treve') then 'attente' when k='don' then 'ok' else '' end);
    if k='don' then perform sk.gain(t.id,0,-c); perform sk.gain(o.id,0,c); end if;
    perform sk.ev(g.id,o.id,'msg',t.name||case k when 'don' then ' vous versent '||c||' crédits. ' when 'offre' then ' vous proposent '||c||' crédits : ' when 'demande' then ' vous réclament '||c||' crédits : ' when 'treve' then ' vous proposent une trêve de 15 minutes. ' else ' : ' end||r);
    return jsonb_build_object('ok',true);

  elsif p_action='deal' then
    select * into mg from sk.msgs where id=(p->>'id')::int and vers=t.id and etat='attente' for update;
    if not found then return jsonb_build_object('error','Cette proposition n''est plus valable.'); end if;
    select * into o from sk.teams where id=mg.de;
    if not coalesce((p->>'ok')::boolean,false) then
      update sk.msgs set etat='non' where id=mg.id; perform sk.ev(g.id,o.id,'msg',t.name||' refusent votre proposition.'); return jsonb_build_object('ok',true);
    end if;
    if mg.genre='offre' then if o.credits<mg.credits then update sk.msgs set etat='non' where id=mg.id; return jsonb_build_object('error','Ils n''ont plus cette somme. Offre annulée.'); end if; perform sk.gain(o.id,0,-mg.credits); perform sk.gain(t.id,0,mg.credits);
    elsif mg.genre='demande' then if t.credits<mg.credits then return jsonb_build_object('error','Vous n''avez pas cette somme.'); end if; perform sk.gain(t.id,0,-mg.credits); perform sk.gain(o.id,0,mg.credits);
    elsif mg.genre='treve' then perform sk.set_cd(g.id,'duel:'||least(t.id,o.id)||':'||greatest(t.id,o.id),900); end if;
    update sk.msgs set etat='ok' where id=mg.id;
    perform sk.ev(g.id,o.id,'msg',t.name||' acceptent votre proposition.'||case when mg.genre='treve' then ' Pas de duel entre vous pendant 15 minutes.' else '' end);
    return jsonb_build_object('ok',true);

  elsif p_action='duel' then
    n := (p->>'team')::int; select * into o from sk.teams where id=n and game=g.id and id<>t.id;
    if not found then return jsonb_build_object('error','Équipe inconnue.'); end if;
    if g.status<>'live' or g.phase not between 1 and 3 then return jsonb_build_object('error','Pas de duel pendant cette phase.'); end if;
    if me.ko_until>now() then return jsonb_build_object('error','Vous êtes K.-O.'); end if;
    if sk.busy(me.id) then return jsonb_build_object('error','Vous êtes déjà en duel.'); end if;
    if sk.cd(g.id,'duel:'||least(t.id,n)||':'||greatest(t.id,n)) is not null then return jsonb_build_object('error','Trêve en cours entre vos deux équipes.'); end if;
    if me.lat is null then return jsonb_build_object('error','Position inconnue.'); end if;
    select array_agg(x) into e2 from unnest(sk.around(n,me.lat,me.lng,130)) x where not sk.busy(x);
    if coalesce(cardinality(e2),0)=0 then return jsonb_build_object('error','Trop loin : il faut être à portée de vue.'); end if;
    select array_agg(x) into e1 from unnest(sk.around(t.id,me.lat,me.lng,130)) x where not sk.busy(x) and x<>me.id;
    k := coalesce(p->>'enjeu','bourse'); if k not in ('bourse','secteur','double') then k := 'bourse'; end if;
    select x.id into sid from sk.sectors x where sk.dist(me.lat,me.lng,x.lat,x.lng)<=130 order by sk.dist(me.lat,me.lng,x.lat,x.lng) limit 1;
    i := sk.duel_create(g.id,'duel',array[t.id,n],array[me.id]||coalesce(e1,'{}')||e2,sid,k,t.id);
    perform sk.ev(g.id,o.id,'alerte',t.name||' vous défient ! Enjeu : '||case k when 'bourse' then '40 % des crédits.' when 'secteur' then 'un secteur.' else 'quitte ou double.' end||' À vous de choisir l''arme.');
    return jsonb_build_object('ok',true,'id',i);

  elsif p_action='arme' then
    select * into d from sk.duels where id=(p->>'duel')::int and status='defi' and me.id=any(players) for update;
    if not found then return jsonb_build_object('error','L''arme est déjà choisie.'); end if;
    if d.par=t.id then return jsonb_build_object('error','C''est à l''équipe défiée de choisir.'); end if;
    perform sk.duel_go(d.id,p->>'type'); return jsonb_build_object('ok',true);

  elsif p_action='move' then
    select * into d from sk.duels where id=(p->>'duel')::int and t.id=any(teams) and (me.id=any(players) or kind='final') for update;
    if not found then return jsonb_build_object('error','Duel terminé.'); end if;
    return sk.duel_move(d,t.id,p);

  elsif p_action='claim' then
    select * into dr from sk.drops where id=(p->>'id')::int and game=g.id and claimed_by is null and expires_at>now() for update;
    if not found then return jsonb_build_object('error','Trop tard, il n''y a plus rien.'); end if;
    if me.ko_until>now() then return jsonb_build_object('error','Vous êtes K.-O.'); end if;
    if not sk.pnear(me.id,dr.lat,dr.lng,45) then return jsonb_build_object('error','Rapprochez-vous (45 m).'); end if;
    update sk.drops set claimed_by=t.id where id=dr.id;
    if dr.reward ? 'praline' then
      update sk.games set praline=me.id where id=g.id; perform sk.stat(t.id,'pralines');
      perform sk.ev(g.id,null,'alerte',me.name||' ('||t.name||') a la Praline d''or ! Sa position est visible de tous.'); return jsonb_build_object('ok',true,'praline',true,'reward',dr.reward);
    end if;
    perform sk.gain(t.id,coalesce((dr.reward->>'points')::int,0)+10,coalesce((dr.reward->>'credits')::int,0));
    k := dr.reward->>'item'; if k is not null then update sk.teams set inv=jsonb_set(inv,array[k],to_jsonb(coalesce((inv->>k)::int,0)+1)) where id=t.id; end if;
    perform sk.stat(t.id,'caisses'); perform sk.ev(g.id,null,'drop',t.name||' récupèrent : '||dr.label||'.');
    return jsonb_build_object('ok',true,'reward',dr.reward,'item',sk.item_name(k));

  elsif p_action='blind' then
    select * into bl from sk.blind where id=(p->>'id')::int and game=g.id and closed_at is null for update;
    if not found then return jsonb_build_object('error','Trop tard !'); end if;
    j := coalesce(bl.answers->t.id::text,'{"t":false,"a":false,"n":0}');
    if (j->>'n')::int>=6 or ((j->>'t')::boolean and (j->>'a')::boolean) then return jsonb_build_object('error','Votre équipe a déjà tout joué.'); end if;
    select * into zo from sk.songs where id=bl.song;
    ft := sk.pareil(p->>'titre',zo.title,zo.at); fa := sk.pareil(p->>'artiste',zo.artist,zo.aa); c := 0;
    if ft and not (j->>'t')::boolean then c := c+20; end if; if fa and not (j->>'a')::boolean then c := c+20; end if;
    ft := ft or (j->>'t')::boolean; fa := fa or (j->>'a')::boolean;
    if ft and fa and not exists(select 1 from jsonb_each(bl.answers) z where z.key<>t.id::text and (z.value->>'t')::boolean and (z.value->>'a')::boolean) then c := c+20; end if;
    n := (j->>'n')::int+1; bl.answers := bl.answers||jsonb_build_object(t.id::text,jsonb_build_object('t',ft,'a',fa,'n',n)); update sk.blind set answers=bl.answers where id=bl.id;
    if c>0 then perform sk.gain(t.id,c,c/3); perform sk.ev(g.id,null,'bonus',t.name||' marquent '||c||' points au blind test.'); end if;
    if ft and fa then perform sk.stat(t.id,'blind'); end if;
    if (select count(*) from jsonb_each(bl.answers) z where ((z.value->>'t')::boolean and (z.value->>'a')::boolean) or (z.value->>'n')::int>=6)>=(select count(*) from sk.teams where game=g.id) then perform sk.blind_close(bl); end if;
    return jsonb_build_object('ok',ft and fa,'titre',ft,'artiste',fa,'reste',6-n,'fini',n>=6,'pts',c)||case when (ft and fa) or n>=6 then jsonb_build_object('right',sk.song_name(zo.id)) else '{}'::jsonb end;

  elsif p_action='chat' then
    if g.status<>'live' then return jsonb_build_object('error','Fernand n''est pas encore arrivé.'); end if;
    if (select count(*) from sk.chat where team=t.id and who='me' and at>now()-interval '30 minutes')>=25 then return jsonb_build_object('error','Fernand en a assez pour l''instant.'); end if;
    r := left(trim(regexp_replace(coalesce(p->>'msg',''),'[<>]','','g')),240); if r='' then return jsonb_build_object('error','Message vide.'); end if;
    insert into sk.chat(game,team,who,msg) values(g.id,t.id,'me',r);
    r := sk.informer_local(t,r); insert into sk.chat(game,team,who,msg) values(g.id,t.id,'bot',r);
    return jsonb_build_object('ok',true,'reply',r);
  elsif p_action='chat_log' then
    return jsonb_build_object('log',(select coalesce(jsonb_agg(jsonb_build_object('w',z.who,'m',z.msg) order by z.id),'[]') from (select * from sk.chat where team=t.id order by id desc limit 30) z));
  end if;
  return jsonb_build_object('error','Action inconnue.');
end $$;

-- ── API : actions du maître du jeu ──────────────────────────────────
create or replace function public.sk_gm(p_token text, p_action text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare me sk.players; g sk.games; tid int; tn text; n int; f sk.photos; h sk.holdings; c sk.challenges; ts int[]; pl int[]; txt text; i int; d sk.duels; x record;
begin
  select * into me from sk.players where token=p_token and role='gm';
  if not found then return jsonb_build_object('error','session'); end if;
  perform sk.tick(me.game); select * into g from sk.games where id=me.game;
  tid := (p->>'team')::int; n := (p->>'n')::int;
  if tid is not null then select name into tn from sk.teams where id=tid and game=g.id; if tn is null then return jsonb_build_object('error','Équipe inconnue.'); end if; end if;
  txt := left(trim(regexp_replace(coalesce(p->>'msg',''),'[<>]','','g')),400);
  case p_action
  when 'start' then
    if g.status<>'lobby' then return jsonb_build_object('error','Déjà lancée.'); end if;
    update sk.games set status='live',started_at=now(),last_tick=now() where id=g.id; perform sk.enter_phase(g.id,0);
  when 'pause' then update sk.games set status='paused' where id=g.id and status='live'; perform sk.ev(g.id,null,'info','Partie en pause.');
  when 'resume' then update sk.games set status='live',last_tick=now(),ended_at=null where id=g.id and status in ('paused','ended'); perform sk.ev(g.id,null,'info','La partie reprend.');
  when 'next' then if g.status<>'live' then return jsonb_build_object('error','La partie n''est pas en cours.'); end if; if g.phase<4 then perform sk.enter_phase(g.id,g.phase+1); end if;
  when 'time' then update sk.games set phase_left=greatest(0,phase_left+n*60) where id=g.id;
  when 'plan' then
    if (select count(*) from jsonb_array_elements(p->'plan') z where (z#>>'{}')::int between 1 and 240)<>5 then return jsonb_build_object('error','Durées invalides.'); end if;
    update sk.games set plan=(select array_agg((z.value#>>'{}')::int order by z.ordinality) from jsonb_array_elements(p->'plan') with ordinality z) where id=g.id;
    if g.status='lobby' then update sk.games set phase_left=plan[1]*60 where id=g.id; end if;
  when 'say' then
    if txt='' then return jsonb_build_object('error','Message vide.'); end if;
    insert into sk.msgs(game,vers,auteur,txt) values(g.id,tid,'Maître du jeu',txt); perform sk.ev(g.id,tid,'mj','Maître du jeu : '||txt);
  when 'drop' then
    insert into sk.drops(game,lat,lng,label,reward,expires_at) values(g.id,(p->>'lat')::float,(p->>'lng')::float,left(coalesce(nullif(p->>'label',''),'Caisse de ravitaillement'),60),coalesce(p->'reward','{"credits":60}'),now()+make_interval(mins=>coalesce(n,15)));
    perform sk.ev(g.id,null,'drop','Largage : '||left(coalesce(nullif(p->>'label',''),'caisse de ravitaillement'),60)||'. Regardez la carte !');
  when 'praline' then
    if g.status<>'live' or g.phase not between 1 and 3 then return jsonb_build_object('error','La Praline d''or se joue entre l''Acte I et l''Acte III.'); end if;
    update sk.drops set expires_at=now() where game=g.id and claimed_by is null and reward ? 'praline'; perform sk.praline_drop(g.id,(p->>'lat')::float,(p->>'lng')::float);
  when 'gage' then txt := sk.curse(tid,'Le maître du jeu'); if txt is not null then return jsonb_build_object('error',txt); end if;
  when 'heal_gage' then update sk.teams set gage=null where id=tid; perform sk.ev(g.id,tid,'mj','Malédiction levée par le maître du jeu.');
  when 'bounty' then update sk.teams set bounty=(id=tid) where game=g.id; perform sk.ev(g.id,null,'alerte','Prime sur '||sk.les(tn)||' : 120 points pour qui les bat en duel.');
  when 'credits' then perform sk.gain(tid,0,n); perform sk.ev(g.id,tid,'mj',case when n>=0 then 'Le maître du jeu vous accorde ' else 'Le maître du jeu vous retire ' end||abs(n)||' crédits.');
  when 'points' then perform sk.gain(tid,n,0); perform sk.ev(g.id,tid,'mj',case when n>=0 then 'Le maître du jeu vous accorde ' else 'Le maître du jeu vous retire ' end||abs(n)||' points.');
  when 'item' then update sk.teams set inv=jsonb_set(inv,array[p->>'item'],to_jsonb(coalesce((inv->>(p->>'item'))::int,0)+1)) where id=tid and sk.price(p->>'item') is not null; perform sk.ev(g.id,tid,'mj','Le maître du jeu vous offre : '||sk.item_name(p->>'item')||'.');
  when 'ko' then update sk.players set ko_until=now()+make_interval(mins=>coalesce(n,3)) where team=tid; perform sk.ev(g.id,null,'alerte',tn||' sont K.-O. sur décision du maître du jeu.');
  when 'heal' then update sk.players set ko_until=null where team=tid; perform sk.ev(g.id,tid,'mj','Vous êtes de nouveau debout.');
  when 'owner' then
    if exists(select 1 from sk.sectors where id=p->>'sector' and hq_idx is not null) then return jsonb_build_object('error','Un QG ne change pas de mains.'); end if;
    perform sk.set_owner(g.id,p->>'sector',tid,case when tid is null then 0 else coalesce(n,1) end);
    perform sk.ev(g.id,null,'mj','Décision du maître du jeu : '||(select name from sk.sectors where id=p->>'sector')||case when tid is null then ' redevient neutre.' else ' revient '||sk.aux(tn)||'.' end);
  when 'double' then update sk.games set double_until=now()+make_interval(mins=>coalesce(n,10)) where id=g.id; perform sk.ev(g.id,null,'bonus','Heure de pointe : revenus doublés pendant '||coalesce(n,10)||' minutes !');
  when 'reveal' then update sk.teams set sonar_until=now()+interval '3 minutes', jam_until=null where game=g.id; perform sk.ev(g.id,null,'alerte','Projecteurs allumés : positions exactes de tout le monde pendant 3 minutes.');
  when 'duel' then
    if (p->>'a')::int=(p->>'b')::int or (select count(*) from sk.teams where game=g.id and id in ((p->>'a')::int,(p->>'b')::int))<>2 then return jsonb_build_object('error','Choisissez deux équipes différentes.'); end if;
    ts := array[(p->>'a')::int,(p->>'b')::int];
    if exists(select 1 from sk.duels where game=g.id and status in ('defi','live') and teams && ts) then return jsonb_build_object('error','Une de ces équipes est déjà en duel.'); end if;
    select array_agg(id) into pl from sk.players where team=any(ts); if (select count(distinct team) from sk.players where team=any(ts))<2 then return jsonb_build_object('error','Il faut au moins un joueur dans chaque équipe.'); end if;
    i := sk.duel_create(g.id,'duel',ts,pl,null,'bourse',null); perform sk.duel_go(i,coalesce(p->>'type','tir')); perform sk.ev(g.id,null,'duel','Le maître du jeu ordonne un duel !');
  when 'arbitre' then
    select * into d from sk.duels where id=(p->>'id')::int and game=g.id and status='live' and type='face' for update; if not found or not tid=any(d.teams) then return jsonb_build_object('error','Duel introuvable.'); end if;
    perform sk.duel_end(d.id,tid);
  when 'final' then
    if g.status<>'live' then return jsonb_build_object('error','La partie n''est pas en cours.'); end if;
    if g.phase<4 then return jsonb_build_object('error','L''assaut se lance pendant la dernière phase.'); end if;
    if exists(select 1 from sk.duels where game=g.id and (status in ('defi','live') or (kind='final' and status='done'))) then return jsonb_build_object('error','Bataille déjà en cours ou déjà jouée.'); end if;
    select array_agg(id order by idx) into ts from sk.teams where game=g.id; select coalesce(array_agg(id),'{}') into pl from sk.players where team=any(ts);
    i := sk.duel_create(g.id,'final',ts,pl,null,'bourse',null); perform sk.duel_go(i,'tir'); perform sk.ev(g.id,null,'duel','L''assaut final commence !');
  when 'duel_cancel' then update sk.duels set status='fled',done_at=now() where game=g.id and status in ('defi','live'); perform sk.ev(g.id,null,'mj','Duel annulé par le maître du jeu.');
  when 'photo' then
    select * into f from sk.photos where id=(p->>'id')::int and game=g.id for update; if not found or f.status<>'pending' then return jsonb_build_object('error','Photo déjà jugée.'); end if;
    if p->>'v'='no' then
      update sk.photos set status='rejected' where id=f.id; perform sk.gain(f.team,case when f.mission is null then -30 when f.defi is null then -20 else -45 end,0);
      select * into h from sk.holdings where game=g.id and sector=f.sector;
      if h.team=f.team and f.mission is not null then perform sk.set_owner(g.id,f.sector,f.team,h.level-1); end if;
      perform sk.ev(g.id,f.team,'alerte','Refusé par le maître du jeu ('||(select name from sk.sectors where id=f.sector)||')'||case when f.mission is null then '.' else ' : le secteur perd un niveau.' end);
    else
      update sk.photos set status='ok',loved=(p->>'v'='love') where id=f.id;
      if p->>'v'='love' then perform sk.gain(f.team,30,10); perform sk.stat(f.team,'coups_de_coeur'); perform sk.ev(g.id,null,'bonus','Coup de cœur du maître du jeu pour '||sk.les((select name from sk.teams where id=f.team))||', '||(select name from sk.sectors where id=f.sector)||' (+30).'); end if;
    end if;
  when 'blind' then if g.status<>'live' then return jsonb_build_object('error','La partie n''est pas en cours.'); end if; if exists(select 1 from sk.blind where game=g.id and closed_at is null) then return jsonb_build_object('error','Un blind test est déjà lancé.'); end if; perform sk.blind_start(g.id);
  when 'challenge' then
    update sk.challenges set closed=true where game=g.id;
    insert into sk.challenges(game,title,txt,pts,until) values(g.id,left(p->>'title',60),left(p->>'txt',300),coalesce((p->>'pts')::int,50),now()+make_interval(mins=>coalesce(n,8)));
    perform sk.ev(g.id,null,'defi','Défi éclair : '||left(p->>'title',60)||' (+'||coalesce((p->>'pts')::int,50)||').');
  when 'challenge_end' then
    select * into c from sk.challenges where game=g.id and not closed order by id desc limit 1; if not found then return jsonb_build_object('error','Pas de défi en cours.'); end if;
    update sk.challenges set closed=true,winner=tid where id=c.id;
    if tid is not null then perform sk.gain(tid,c.pts,20); perform sk.stat(tid,'defis'); perform sk.ev(g.id,null,'bonus',tn||' gagnent le défi « '||c.title||' » (+'||c.pts||').'); else perform sk.ev(g.id,null,'info','Défi terminé, sans vainqueur.'); end if;
  when 'autopilot' then update sk.games set autopilot=(p->>'on')::boolean, next_drop=clock+600 where id=g.id;
  when 'sandbox' then
    update sk.games set sandbox=(p->>'on')::boolean where id=g.id; delete from sk.players where game=g.id and bot; update sk.players set lat=null,lng=null,pos_at=null,zat=null where game=g.id;
  when 'bots' then
    if not g.sandbox then return jsonb_build_object('error','Seulement en mode répétition.'); end if;
    for x in select t.* from sk.teams t where t.game=g.id and not exists(select 1 from sk.players q where q.team=t.id) loop
      insert into sk.players(game,team,role,name,token,bot,lat,lng,acc,pos_at) select g.id,x.id,'player','Robot',replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),true,s.lat,s.lng,8,now() from sk.sectors s where s.id=x.hq; i := 1;
    end loop;
    if i is null then return jsonb_build_object('error','Toutes les équipes ont déjà un joueur.'); end if;
  when 'rename' then update sk.teams set name=left(trim(regexp_replace(p->>'name','[<>]','','g')),24) where id=tid and trim(p->>'name')<>'';
  when 'kick' then update sk.games set praline=null,next_praline=clock where id=g.id and praline=(p->>'id')::int; delete from sk.players where id=(p->>'id')::int and game=g.id and role='player';
  when 'end' then
    update sk.games set status='ended',ended_at=now(),praline=null where id=g.id; update sk.duels set status='fled',done_at=now() where game=g.id and status in ('defi','live');
    update sk.players set lat=null,lng=null,pos_at=null,zlat=null,zlng=null,zat=null where game=g.id;
    perform sk.ev(g.id,null,'phase','Partie terminée ! Ouvrez le bilan.');
  when 'reset' then perform sk.reset_game(g.id); if coalesce((p->>'players')::boolean,false) then delete from sk.players where game=g.id and role='player'; end if;
  else return jsonb_build_object('error','Action inconnue.'); end case;
  return jsonb_build_object('ok',true);
end $$;

-- ── API : photos, bilan, informateur ───────────────────────────────
create or replace function public.sk_team(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare t sk.teams; begin
  select * into t from sk.teams where code=upper(trim(p_code));
  if not found then perform pg_sleep(0.4); return jsonb_build_object('error','Code d''équipe inconnu.'); end if;
  return jsonb_build_object('name',t.name,'color',t.color,'shape',t.shape,'players',(select coalesce(jsonb_agg(name),'[]') from sk.players where team=t.id));
end $$;

create or replace function public.sk_photo(p_token text, p_id int) returns jsonb language plpgsql security definer set search_path='' as $$
declare me sk.players; f sk.photos; begin
  select * into me from sk.players where token=p_token; if not found then return jsonb_build_object('error','session'); end if;
  select * into f from sk.photos where id=p_id and game=me.game;
  if not found or not (me.role='gm' or f.team=me.team or (select status from sk.games where id=me.game)='ended') then return jsonb_build_object('error','Photo introuvable.'); end if;
  return jsonb_build_object('data',f.data,'media',f.media);
end $$;

create or replace function public.sk_recap(p_token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare me sk.players; g sk.games; allv boolean; begin
  select * into me from sk.players where token=p_token; if not found then return jsonb_build_object('error','session'); end if;
  select * into g from sk.games where id=me.game; allv := me.role='gm' or g.status='ended';
  return jsonb_build_object('all',allv,'status',g.status,'t0',extract(epoch from g.started_at),'t1',extract(epoch from coalesce(g.ended_at,now())),
   'teams',(select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'color',t.color,'shape',t.shape,'score',case when allv then round(t.score) end,'stats',t.stats,'obj',sk.objective(t.objective)->>'nom','obj_done',t.objective_done,
      'n',(select count(*) from sk.holdings h where h.team=t.id),'visites',(select count(*) from sk.visits v where v.team=t.id)) order by t.score desc) from sk.teams t where t.game=g.id and (allv or t.id=me.team)),
   'photos',(select coalesce(jsonb_agg(jsonb_build_object('id',f.id,'t',f.team,'s',f.sector,'n',f.n,'by',f.by_name,'media',f.media,'defi',f.defi,'loved',f.loved) order by f.loved desc,f.id),'[]') from sk.photos f where f.game=g.id and f.status<>'rejected' and (allv or f.team=me.team)),
   'visited',(select coalesce(jsonb_agg(distinct v.sector),'[]') from sk.visits v where v.game=g.id and (allv or v.team=me.team)),
   'tracks',(select coalesce(jsonb_agg(jsonb_build_array(k.team,round(extract(epoch from k.at)),round(k.lat::numeric,5),round(k.lng::numeric,5)) order by k.at),'[]') from sk.tracks k where k.game=g.id and (allv or k.team=me.team)),
   'caps',case when allv then (select coalesce(jsonb_agg(jsonb_build_array(round(extract(epoch from c.at)),c.sector,c.team,c.level) order by c.at),'[]') from sk.captures c where c.game=g.id) else '[]'::jsonb end);
end $$;

create or replace function public.sk_informer_open(p_token text, p_msg text) returns jsonb language plpgsql security definer set search_path='' as $$
declare me sk.players; t sk.teams; g sk.games; m text; begin
  select * into me from sk.players where token=p_token and role='player'; if not found then return jsonb_build_object('error','session'); end if;
  select * into g from sk.games where id=me.game; select * into t from sk.teams where id=me.team;
  if g.status<>'live' then return jsonb_build_object('error','Fernand n''est pas encore arrivé.'); end if;
  if (select count(*) from sk.chat where team=t.id and who='me' and at>now()-interval '30 minutes')>=25 then return jsonb_build_object('error','Fernand en a assez pour l''instant.'); end if;
  m := left(trim(regexp_replace(coalesce(p_msg,''),'[<>]','','g')),240); if m='' then return jsonb_build_object('error','Message vide.'); end if;
  insert into sk.chat(game,team,who,msg) values(g.id,t.id,'me',m);
  return jsonb_build_object('team',t.name,'player',me.name,'ready',t.intel_at is null or t.intel_at<now()-interval '20 minutes',
    'log',(select jsonb_agg(jsonb_build_object('w',z.who,'m',z.msg) order by z.id) from (select * from sk.chat where team=t.id order by id desc limit 10) z));
end $$;

create or replace function public.sk_informer_close(p_token text, p_reply text, p_give boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare me sk.players; t sk.teams; r text; begin
  select * into me from sk.players where token=p_token and role='player'; if not found then return jsonb_build_object('error','session'); end if;
  select * into t from sk.teams where id=me.team for update;
  if p_reply is null then select sk.informer_local(t,(select msg from sk.chat where team=t.id and who='me' order by id desc limit 1)) into r;
  else
    r := left(p_reply,500);
    if p_give and (t.intel_at is null or t.intel_at<now()-interval '20 minutes') then
      r := r||' '||sk.make_intel(t.id); update sk.teams set intel_at=now(),riddle=null where id=t.id; perform sk.stat(t.id,'tuyaux'); end if;
  end if;
  insert into sk.chat(game,team,who,msg) values(t.game,t.id,'bot',r);
  return jsonb_build_object('ok',true,'reply',r);
end $$;

-- ── Droits ──────────────────────────────────────────────────────────
revoke all on all functions in schema sk from public;
revoke all on function public.sk_informer_open(text,text), public.sk_informer_close(text,text,boolean) from public, anon, authenticated;
grant execute on function public.sk_informer_open(text,text), public.sk_informer_close(text,text,boolean) to service_role;
revoke all on function public.sk_join(text,text), public.sk_team(text), public.sk_sync(text,bigint,double precision,double precision,double precision), public.sk_act(text,text,jsonb), public.sk_gm(text,text,jsonb), public.sk_photo(text,int), public.sk_recap(text) from public, authenticated;
grant execute on function public.sk_join(text,text), public.sk_team(text), public.sk_sync(text,bigint,double precision,double precision,double precision), public.sk_act(text,text,jsonb), public.sk_gm(text,text,jsonb), public.sk_photo(text,int), public.sk_recap(text) to anon;
