create table users (
  id uuid primary key default gen_random_uuid(),
  discord_id text not null unique,
  name text not null,
  avatar_url text,
  is_public boolean not null default false,
  -- Sube con cada guardado: detecta si otro dispositivo cambió la lista.
  list_version integer not null default 0,
  created_at timestamptz not null default now()
);

create table entries (
  user_id uuid not null references users on delete cascade,
  place integer not null, -- orden en la lista personal
  name text not null,
  level_id integer,
  attempts integer,
  enjoyment double precision,
  date date,
  top_then integer,
  primary key (user_id, place)
);

create table sessions (
  token_hash bytea primary key,
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null
);
