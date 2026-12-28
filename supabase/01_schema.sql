-- SEKTOR : schéma privé. Rien n'est lisible directement avec la clé publique :
-- tout passe par les fonctions public.sk_* (fichier 02), qui vérifient le jeton du joueur.
create schema if not exists sk;
revoke all on schema sk from public;

create table sk.sectors(
  id text primary key, ord int not null, name text not null, short text not null,
  lat double precision not null, lng double precision not null,
  inner_zone boolean not null, hq_idx int);

create table sk.quiz(
  id serial primary key, sector text not null references sk.sectors, n int not null,
  q text not null, choices jsonb not null, answer int not null, unique(sector,n));

create table sk.riddles(id serial primary key, q text not null, a text[] not null);

create table sk.songs(id serial primary key, ref bigint not null unique, artist text not null, title text not null, year int not null, fr boolean not null, at text[] not null default '{}', aa text[] not null default '{}');
create table sk.faces(id serial primary key, txt text not null unique);
create table sk.gages(id serial primary key, media text not null, txt text not null unique);
create table sk.defis(id serial primary key, media text not null, txt text not null unique);

create table sk.games(
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  status text not null default 'lobby',           -- lobby | live | paused | ended
  phase int not null default 0,                   -- 0 déploiement 1 conquête 2 guerre 3 tempête 4 assaut
  phase_left double precision not null default 0, -- secondes de jeu restantes
  clock double precision not null default 0,      -- secondes de jeu écoulées
  last_tick timestamptz not null default now(),
  plan int[] not null default '{15,60,65,25,15}',
  started_at timestamptz, ended_at timestamptz,
  autopilot boolean not null default true, next_drop double precision not null default 1500, next_blind double precision not null default 2400, next_praline double precision not null default 1800, praline int,
  double_until timestamptz, sandbox boolean not null default false,
  hide_scores boolean not null default false);

create table sk.teams(
  id serial primary key, game uuid not null references sk.games on delete cascade, idx int not null,
  name text not null, color text not null, shape text not null, code text not null unique,
  score double precision not null default 0, credits double precision not null default 60,
  inv jsonb not null default '{}', gage jsonb, jam_until timestamptz, sonar_until timestamptz,
  objective text not null default '', objective_done boolean, bounty boolean not null default false,
  hq text not null references sk.sectors, riddle int, intel_at timestamptz,
  stats jsonb not null default '{}', unique(game,idx));

create table sk.players(
  id serial primary key, game uuid not null references sk.games on delete cascade,
  team int references sk.teams on delete cascade, role text not null, name text not null,
  token text not null unique, lat double precision, lng double precision, acc double precision,
  pos_at timestamptz, seen timestamptz not null default now(), ko_until timestamptz, bot boolean not null default false, cible text,
  zlat double precision, zlng double precision, zat timestamptz);
create index on sk.players(game);

create table sk.holdings(
  game uuid not null references sk.games on delete cascade, sector text not null references sk.sectors,
  team int references sk.teams on delete cascade, level int not null default 0,
  shield_until timestamptz, mine_team int references sk.teams on delete cascade, primary key(game,sector));

create table sk.missions(
  id serial primary key, game uuid not null references sk.games on delete cascade,
  team int not null references sk.teams on delete cascade, player int, sector text not null references sk.sectors,
  kind text not null, n int not null default 0, status text not null default 'open',
  payload jsonb not null default '{}', effect text, at timestamptz not null default now(), done_at timestamptz);
create index on sk.missions(game,team,sector);

create table sk.photos(
  id serial primary key, game uuid not null references sk.games on delete cascade,
  team int not null references sk.teams on delete cascade, sector text not null references sk.sectors,
  mission int references sk.missions on delete cascade, by_name text, n int not null default 0,
  media text not null default 'photo', defi text, data text, status text not null default 'pending', loved boolean not null default false,
  at timestamptz not null default now());
create index on sk.photos(game,status);

create table sk.visits(
  game uuid not null references sk.games on delete cascade, team int not null references sk.teams on delete cascade,
  sector text not null references sk.sectors, at timestamptz not null default now(), primary key(team,sector));

create table sk.events(
  id bigserial primary key, game uuid not null references sk.games on delete cascade,
  team int references sk.teams on delete cascade, gm boolean not null default false,
  kind text not null, msg text not null, at timestamptz not null default now());
create index on sk.events(game,id);

create table sk.drops(
  id serial primary key, game uuid not null references sk.games on delete cascade,
  lat double precision not null, lng double precision not null, label text not null,
  reward jsonb not null, expires_at timestamptz not null, claimed_by int references sk.teams on delete cascade);

create table sk.duels(
  id serial primary key, game uuid not null references sk.games on delete cascade, kind text not null default 'duel',
  type text, stake text not null default 'bourse', par int, players int[] not null default '{}', meta jsonb not null default '{}',
  teams int[] not null, st jsonb not null, round int not null default 1, moves jsonb not null default '{}',
  deadline timestamptz not null, log jsonb not null default '[]', status text not null default 'live',
  winner int, sector text, ranking int[] not null default '{}', at timestamptz not null default now(), done_at timestamptz);
create index on sk.duels(game,status);

create table sk.cooldowns(game uuid not null references sk.games on delete cascade, key text not null,
  until timestamptz not null, primary key(game,key));

create table sk.challenges(
  id serial primary key, game uuid not null references sk.games on delete cascade, title text not null, txt text not null,
  pts int not null, until timestamptz not null, winner int references sk.teams on delete cascade, closed boolean not null default false);

create table sk.blind(
  id serial primary key, game uuid not null references sk.games on delete cascade, song int not null references sk.songs,
  until timestamptz not null, answers jsonb not null default '{}',
  closed_at timestamptz);

create table sk.chat(
  id serial primary key, game uuid not null references sk.games on delete cascade,
  team int not null references sk.teams on delete cascade, who text not null, msg text not null,
  at timestamptz not null default now());

create table sk.msgs(
  id serial primary key, game uuid not null references sk.games on delete cascade,
  de int references sk.teams on delete cascade, vers int references sk.teams on delete cascade, mj boolean not null default false,
  auteur text not null, txt text not null, genre text not null default 'msg', credits int not null default 0,
  etat text not null default '', at timestamptz not null default now());
create index on sk.msgs(game,id);
-- de null = maître du jeu ; vers null et mj faux = à tout le monde ; mj vrai = au maître du jeu

create table sk.tracks(game uuid not null references sk.games on delete cascade, team int not null references sk.teams on delete cascade,
  at timestamptz not null default now(), lat double precision not null, lng double precision not null);
create index on sk.tracks(game,at);

create table sk.captures(game uuid not null references sk.games on delete cascade, at timestamptz not null default now(),
  sector text not null, team int, level int not null);

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='sk' loop
    execute format('alter table sk.%I enable row level security', t);
  end loop; end $$;
