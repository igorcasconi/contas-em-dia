-- Keep-alive: query mínima chamada pelo GitHub Actions para o projeto não pausar por inatividade.
-- Não acessa tabelas; executável só por anon (chave publishable).
create function public.keep_alive()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select 1;
$$;

revoke execute on function public.keep_alive() from public, authenticated, service_role;
grant execute on function public.keep_alive() to anon;
