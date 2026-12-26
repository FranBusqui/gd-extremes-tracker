-- Los envíos a la AREDL de cada usuario, como estaban la última vez que los consultó.
-- Se guardan y se leen siempre todos juntos.
create table submissions (
  user_id uuid primary key references users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
