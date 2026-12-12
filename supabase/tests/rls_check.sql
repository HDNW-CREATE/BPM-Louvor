-- Teste manual de RLS com dois usuários diferentes.
-- Rode no SQL Editor do Supabase DEPOIS de criar duas contas pelo app
-- (troque os e-mails abaixo pelos das contas de teste).
-- Nada é alterado: tudo roda dentro de uma transação desfeita no final.

begin;

-- Pega os ids das duas contas de teste
create temporary table _t on commit drop as
select
  (select id from auth.users where email = 'teste1@exemplo.com') as user_a,
  (select id from auth.users where email = 'teste2@exemplo.com') as user_b;

-- Cria uma música do usuário A (como service role, sem RLS)
insert into public.songs (id, user_id, title, bpm, file_path)
select '00000000-0000-0000-0000-0000000000a1', user_a, 'Música do A', 120, user_a || '/teste.mp3' from _t;

-- Agora finge ser o usuário B
select set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated')::text, true) from _t;
set local role authenticated;

-- Deve retornar 0: B não enxerga a música do A
select count(*) as musicas_do_a_visiveis_para_b
from public.songs where id = '00000000-0000-0000-0000-0000000000a1';

-- Deve afetar 0 linhas: B não consegue editar nem apagar
update public.songs set title = 'invadido' where id = '00000000-0000-0000-0000-0000000000a1';
delete from public.songs where id = '00000000-0000-0000-0000-0000000000a1';

reset role;
rollback;
