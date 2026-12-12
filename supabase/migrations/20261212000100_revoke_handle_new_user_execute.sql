-- A função só deve rodar pelo gatilho do cadastro, nunca pela API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
