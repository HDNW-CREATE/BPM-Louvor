# BPM Louvor 🎶🐟

App (PWA) para músicos de louvor descobrirem o **BPM** das músicas, ouvirem com clique de metrônomo
sincronizado e organizarem a biblioteca por andamento.

A detecção de BPM roda **no próprio navegador**, com processamento de sinal clássico
(`src/lib/audio/tempoDetector.ts`). Não usa IA nem API paga, e o áudio só sai do aparelho quando você
decide salvar a música na sua biblioteca.

---

## Sumário

1. [Rodar localmente](#1-rodar-localmente)
2. [Criar o projeto no Supabase](#2-criar-o-projeto-no-supabase)
3. [Aplicar as migrations](#3-aplicar-as-migrations)
4. [Configurar autenticação](#4-configurar-autenticação)
5. [Publicar a função de exclusão de conta](#5-publicar-a-função-de-exclusão-de-conta)
6. [Imagens do mascote](#6-imagens-do-mascote)
7. [Variáveis de ambiente](#7-variáveis-de-ambiente)
8. [Scripts](#8-scripts)
9. [Publicar o app](#9-publicar-o-app)
10. [Como funciona a detecção](#10-como-funciona-a-detecção)
11. [Estrutura do projeto](#11-estrutura-do-projeto)

---

## 1. Rodar localmente

Requisitos: **Node.js 20 ou mais novo** (recomendado o LTS atual) e npm.

```bash
npm install
cp .env.example .env      # no Windows (PowerShell): Copy-Item .env.example .env
# preencha o .env (veja a seção 7)
npm run dev
```

Abra <http://localhost:5173>. Sem o `.env` preenchido, o app mostra uma tela explicando o que falta.

## 2. Criar o projeto no Supabase

1. Crie uma conta em <https://supabase.com> e clique em **New project**.
2. Escolha nome, senha do banco e a região mais próxima (ex.: *South America (São Paulo)*).
3. Quando o projeto estiver pronto, abra **Project Settings → API** e copie:
   - **Project URL** → `VITE_SUPABASE_URL`
   - chave **anon / public** (ou **publishable**, nos projetos novos) → `VITE_SUPABASE_ANON_KEY`

> ⚠️ **Nunca** coloque a chave `service_role` (ou *secret*) no `.env` do frontend.
> Ela ignora todas as regras de segurança. Só a função do servidor (seção 5) usa essa chave,
> e o próprio Supabase a injeta lá.

## 3. Aplicar as migrations

A primeira migration, [`20261212000000_init.sql`](supabase/migrations/20261212000000_init.sql), cria:

- as tabelas `profiles` e `songs`, com índices;
- as políticas de **RLS**, para que cada usuário só veja os próprios dados;
- os gatilhos `updated_at` e de criação automática do perfil no cadastro;
- os buckets `songs` (privado) e `avatars` (público), com as políticas de Storage.

As outras ajustam a segurança e os compassos aceitos. Aplique **todas** as de `supabase/migrations/`,
na ordem do nome.

**Opção A: pelo painel (mais simples).** Para cada arquivo, abra **SQL Editor → New query**, cole o
conteúdo e clique em **Run**.

**Opção B: pela CLI do Supabase.**

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF   # o "ref" aparece na URL do painel
npx supabase db push
```

### Conferir o isolamento entre usuários (opcional)

[`supabase/tests/rls_check.sql`](supabase/tests/rls_check.sql) simula dois usuários e confirma que
um não enxerga, edita nem apaga as músicas do outro. Rode no SQL Editor. Ele roda dentro de uma
transação desfeita no final, então não deixa dados para trás.

### Regenerar os tipos do banco

Os tipos em [`src/types/database.ts`](src/types/database.ts) foram escritos à mão no formato do
gerador oficial. Se você alterar o banco, regenere-os:

```bash
npx supabase gen types typescript --linked > src/types/database.ts
```

## 4. Configurar autenticação

Em **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:5173` durante o desenvolvimento. Troque pelo domínio final ao publicar.
- **Redirect URLs:** adicione
  - `http://localhost:5173/**`
  - `https://SEU-DOMINIO/**`

O link de "esqueci minha senha" leva para `/redefinir-senha`, e a confirmação de cadastro volta para `/`.

Nas configurações do provedor **Email** (em **Authentication**), deixe **Confirm email** ligado
(recomendado) e ajuste **Minimum password length** para 8, que é o mínimo usado pelo app.

> Dica: o servidor de e-mail padrão do Supabase tem limite baixo de envios por hora.
> Para uso real, configure um SMTP próprio nas configurações de SMTP do **Authentication**.

## 5. Publicar a função de exclusão de conta

"Excluir minha conta", no Perfil, chama a Edge Function
[`supabase/functions/delete-account`](supabase/functions/delete-account/index.ts). Ela:

1. confere quem está pedindo pelo token do usuário logado;
2. apaga os arquivos dele em `songs/{user_id}/` e `avatars/{user_id}/`;
3. apaga o usuário, e o `on delete cascade` remove o perfil e as músicas.

Para publicar:

```bash
npx supabase functions deploy delete-account
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` são fornecidas automaticamente
pelo Supabase às funções. Você não precisa (nem deve) configurá-las no frontend.

## 6. Imagens do mascote

Os PNGs do peixinho já estão em [`public/mascote/`](public/mascote/). Para trocar algum, mantenha o nome:

| Arquivo | Onde aparece |
| --- | --- |
| `peixe-principal.png` | Splash, telas de login, card de destaque da Home, avisos neutros |
| `icone-512.png`, `icone-192.png`, `apple-touch-icon.png` | Ícone do app instalado (PWA, Android e iPhone). Hoje é o peixe sorrindo, de corpo inteiro, em fundo escuro |
| `../favicon-32.png`, `../favicon-48.png` | Ícone da aba do navegador |
| `icone-1024.png` | Ícone em alta, para divulgação ou lojas de apps. O app em si não carrega este arquivo |
| `icone-maskable-512.png` | Ícone no Android, com mais fundo em volta porque o sistema recorta as bordas |
| `peixe-acenando.png` | Saudação da Home, tela "Analisar", 1º passo do onboarding |
| `peixe-pensativo.png` | Análise em andamento, BPM com pouca confiança, busca sem resultado, 2º passo do onboarding |
| `peixe-comemorando.png` | BPM detectado, música salva, avisos de sucesso |
| `peixe-surpreso.png` | Erros, confirmação de exclusão, página 404 |
| `peixe-lendo-biblia.png` | Biblioteca vazia, menu lateral, "Como funciona" |
| `peixe-orando.png` | Sem conexão, confirmação de e-mail, recuperação de senha |
| `peixe-massinha-cena.png` | 3º passo do onboarding, "Como funciona" |
| `peixe-referencia-angulos.png` | Só referência de desenho. **Não é exibida no app.** |

Se alguma imagem faltar, o app mostra um ícone de peixe no lugar e continua funcionando.

## 7. Variáveis de ambiente

| Variável | Onde pegar | Obrigatória |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Project Settings → API → Project URL | Sim |
| `VITE_SUPABASE_ANON_KEY` | Project Settings → API → anon / publishable key | Sim |

O `.env` está no `.gitignore`. Só o `.env.example` (sem valores) vai para o repositório.

## 8. Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (Vite) |
| `npm run build` | Checagem de tipos + build de produção em `dist/` |
| `npm run preview` | Serve o build de produção em <http://localhost:4173> |
| `npm run typecheck` | Só a checagem do TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Testes unitários (Vitest): tap tempo, marcadores de batida, confiança do BPM, formatação, filtros |

## 9. Publicar o app

O resultado do `npm run build` é um site estático em `dist/`. Funciona em Vercel, Netlify,
Cloudflare Pages e similares:

1. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas variáveis de ambiente da hospedagem.
2. Comando de build: `npm run build`. Pasta de saída: `dist`.
3. Como é um SPA, todas as rotas precisam cair no `index.html`. Isso já está configurado:
   [`public/_redirects`](public/_redirects) cobre a Netlify e [`vercel.json`](vercel.json) cobre a
   Vercel. A Cloudflare Pages já faz isso sozinha quando o projeto não tem `404.html`.
4. Adicione o domínio final na **Site URL** e nas **Redirect URLs** do Supabase (seção 4).

O app só fica instalável (PWA) quando servido por **HTTPS** (ou em `localhost`).

## 10. Como funciona a detecção

0. **Vídeos** (MP4, MOV, M4V, 3GP) também servem: o app tira só o som antes de analisar
   (`src/lib/audio/videoAudio.ts`). Em MP4/MOV, que é o que o celular grava, ele lê só o índice e a
   trilha de áudio do arquivo, sem carregar o vídeo inteiro (`src/lib/audio/mp4Audio.ts`), então
   aceita vídeos de até 4 GB. O som vira um `.aac` (ou `.mp3`), e é esse arquivo pequeno que vai para a
   biblioteca, não o vídeo. Outros formatos são abertos inteiros pelo navegador (até 300 MB) e viram WAV.
1. O arquivo é decodificado e convertido para mono a 24 000 Hz (`src/lib/audio/decode.ts`).
2. `detectTempo()` (`src/lib/audio/tempoDetector.ts`) roda num *Web Worker*, então a tela não trava:
   - mede, 100 vezes por segundo, quanto som **novo** aparece em graves, médios e agudos. Assim
     piano e violão contam, não só o bumbo;
   - vê de quanto em quanto tempo esses ataques se repetem (autocorrelação em janelas de 12 s) e dá
     nota para cada andamento entre 45 e 200 BPM;
   - desempata **metade × dobro**, que têm as mesmas batidas, pelo revezamento de bumbo e caixa, pelo
     que é tocado entre as batidas e pela faixa mais comum de andamento;
   - afina o valor na música inteira e acha o momento da primeira batida.
3. A **confiança** vem de quantos trechos da música confirmam o resultado
   (`src/lib/audio/bpmConfidence.ts`). Quando a metade ou o dobro também seria plausível, o app
   sugere ÷2 ou ×2. Casos difíceis: 6/8 muito lento e violão sozinho, sem bateria.
4. Você pode corrigir com **÷2 / ×2**, **tap tempo** ou digitando o valor. O app guarda a origem
   do BPM: `auto`, `tap` ou `manual`.
5. O metrônomo usa só a Web Audio API, com agendamento antecipado (*lookahead*) a partir de um
   timer em Worker. Nenhum som é gerado por `setInterval`, por isso o clique fica estável mesmo
   com a tela ocupada.
6. A música e o clique têm **volumes separados** (`src/lib/audio/volume.ts`), salvos no aparelho.
   O iPhone ignora `audio.volume`; lá, quando a pessoa baixa a música, ela passa a tocar pela Web
   Audio API, e o iOS pode parar o som com a tela bloqueada.

## 11. Estrutura do projeto

```
src/
  app/            rotas, layout, navegação, proteção de rotas
  components/     UI (shadcn), mascote, player, cards de música
  features/       telas: auth, home, analyze, library, song-detail, metronome, profile…
  hooks/          hooks reutilizáveis (online, debounce, tap tempo…)
  lib/            Supabase, consultas, formatação, áudio (decode, BPM, metrônomo)
  styles/         tokens de cor e CSS global
  types/          tipos do banco e do domínio
supabase/
  migrations/     SQL do banco, RLS e Storage
  functions/      Edge Function delete-account
  tests/          checagem manual de RLS
public/mascote/   imagens do peixinho
```

## Links

- [GetSongBPM](https://getsongbpm.com): pesquisa do BPM de músicas. O link também aparece na tela de
  login e em [`/creditos.html`](public/creditos.html), como pede a API gratuita deles.

---

Feito com carinho para quem serve no louvor. 🙏
