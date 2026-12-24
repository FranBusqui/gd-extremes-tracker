-- Pendientes: niveles que el usuario todavía no completó.
create table goals (
  user_id uuid not null references users on delete cascade,
  place integer not null, -- orden en que los agregó
  name text not null,
  level_id integer,
  attempts integer,
  progress double precision, -- el porcentaje más alto al que llegó
  primary key (user_id, place)
);
