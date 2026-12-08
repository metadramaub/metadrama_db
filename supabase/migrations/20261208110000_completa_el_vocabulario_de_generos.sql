insert into public.vocabularios (categoria, termino, etiqueta, orden, activo)
values
  ('genero', 'paso', 'Paso', 120, true),
  ('genero', 'baile_dialogado', 'Baile dialogado', 130, true),
  ('genero', 'jacara', 'Jácara', 140, true),
  ('genero', 'mojiganga', 'Mojiganga', 150, true)
on conflict (categoria, termino) do nothing;
