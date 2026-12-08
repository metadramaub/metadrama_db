insert into public.vocabularios (categoria, termino, etiqueta, orden, activo)
values
  ('genero', 'farsa', 'Farsa', 60, true),
  ('genero', 'egloga', 'Égloga', 70, true),
  ('genero', 'auto_no_sacramental', 'Auto no sacramental', 80, true),
  ('genero', 'zarzuela', 'Zarzuela', 90, true),
  ('genero', 'opera', 'Ópera', 100, true),
  ('genero', 'fiesta_cantada', 'Fiesta cantada', 110, true)
on conflict (categoria, termino) do nothing;
