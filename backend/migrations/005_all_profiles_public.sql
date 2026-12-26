-- Todos los perfiles son públicos: no hay nada que elegir.
alter table users drop column is_public;
