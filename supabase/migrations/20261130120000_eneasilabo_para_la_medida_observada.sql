begin;

insert into public.metros (slug, nombre, silabas, tipo, descripcion, activo, orden)
values ('eneasilabo', 'Eneasílabo', 9, 'simple', 'Verso de nueve sílabas métricas.', true, 9)
on conflict (slug) do nothing;

do $comprobar$
begin
	if not exists (
		select 1 from public.metros
		where slug = 'eneasilabo' and nombre = 'Eneasílabo' and silabas = 9
			and tipo = 'simple' and arte = 'mayor' and activo
	) then
		raise exception 'El catálogo no dispone del eneasílabo como metro observado de nueve sílabas';
	end if;
end;
$comprobar$;

commit;
