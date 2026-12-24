-- Puntajes de calidad que le da el usuario a cada nivel, de 0 a 100.
alter table entries
  add column gameplay double precision,
  add column decoration double precision,
  add column song double precision;
