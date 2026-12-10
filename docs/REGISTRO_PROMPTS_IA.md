# Registro das interações com a IA (prompts)

Ferramenta usada: **Claude (Anthropic) Modelo Sonnet 5.5 Médio**. Este documento registra como a IA foi usada ao longo
do projeto.


| Chat | Fase | Etapas / commits |
|---|---|---|
| Chat 1 | Planejamento e configuração: geração do [Projeto_com_roteiro_em_etapas.txt](Projeto_com_roteiro_em_etapas.txt) e do SQL base | Antes do commit 0 |
| Chat 2 | Implementação e configuração adicional | Etapas 0 a 7 (commits 0 a 7) |
| P1 (Projeto Claude) | Ajustes da etapa 7 e etapa 8 | Commits 7 (ajustes) e 8 |
| P2 (Projeto Claude) | Sinergia, ginásios e insígnias, com ajustes | Commit 9 |
| P3 (Projeto Claude) | Elite 4, evento lendário e jogo zerado, com ajustes | Commit 10 |
| P4 (Projeto Claude) | Ranking, histórico e acabamento | Commit 11 |
| P5 (Projeto Claude) | Ajustes finais, TMs e efeitos de golpes | Commit 12 |
| P6 (Projeto Claude) | Acertos animados, HM, Move Tutors e status | Commit 13 |
| P7 (Projeto Claude) | README, histórico de commits e este registro | Documentação final |
| P8 (Projeto Claude) | Ajustes finais 2: Pokédex por evolução, reset de TMs/tutores, rede, XP por inimigo e golpes herdados | Commit 14 |

Estratégia: planejar tudo em um documento de requisitos e rodar etapas pequenas (cada uma com
"ok" do aluno antes da próxima) para economizar tokens e manter o controle do código.

---

## Chat 1: Planejamento

- **Objetivo:** Escolher o tema do projeto, o banco de dados e a forma de autenticação; configurar o
  ambiente (Next.js, Supabase, GitHub, banco de dados) antes de gerar código; e produzir um prompt
  único e completo [Projeto_com_roteiro_em_etapas.txt](Projeto_com_roteiro_em_etapas.txt) para começar a codificar em um chat novo,
  gastando menos tokens.

- **Prompt inicial** (enviado junto com o arquivo [Resumo receitas 13-21.txt](Resumo_receitas_13-21.txt):

> eu preciso fazer um trabalho para a diciplina de programação web, esse trabalho consiste em eu
> fazer um projeto, com as seguintes características:
> Usar todos os assuntos das receitas 13 até 21
> Usar banco de dados (supabase ou outro)
> Fazer sua própria API ou usar server actions
> Implementar ao menos uma operação CRUD completa
> Implementar autenticação
> Implementar ao menos 1 página/funcionalidade restrita
>
> mandei o resumo das receitas 13 a 21 para voce entender sobre o que elas abordam, o que eu quero
> agora é que a gente decida sobre o que fazer (o tema do projeto, sobre o que ele vai ser), e
> definir essas outras coisas como banco de dados e essas coisas, me de opções e fale se
> é melhor ou pior e porque

- **Iterações relevantes (perguntas, correções, decisões):**
  1. **Opções de tema, banco e API.** A IA apresentou 5 temas (watchlist de filmes, Pokédex, lista de
     leitura, receitas culinárias e um sem API externa) e 5 opções de banco/autenticação (Supabase,
     Firebase, MongoDB + Auth.js, SQLite/Prisma + Auth.js, Neon + Auth.js), com prós e contras. Recomendou
     **Supabase** (banco + autenticação + RLS) e usar **Route Handler e Server Actions juntos**, e
     mostrou como cada receita (13 a 21) se encaixaria. Sugeriu filmes (OMDb) ou Pokédex.
  2. **Recusa da repetição e proposta do conversor.** Eu disse que já tinha feito uma Pokédex em
     Dart na disciplina anterior e que filmes seria um tema repetido na turma. Propus um conversor de
     playlist do Spotify para o YouTube que escolhesse a versão mais próxima da duração original.
     A IA pesquisou o estado atual das APIs e desaconselhou: o Spotify passou a exigir conta Premium
     do dono do app e limitar a 5 usuários no modo de desenvolvimento (fev/2026); a cota do YouTube
     permite só cerca de 60 a 100 músicas por dia; seria preciso OAuth duplo; e o tema não tinha
     conteúdo estático para o SSG da Receita 21. Decidimos guardar o conversor para um projeto futuro.
  3. **Decisão: Pokémon com simulador de batalha.** Optei por Pokémon (1ª geração) com Supabase,
     com um simulador de batalha para ir além da Pokédex em Dart. A IA sugeriu ideias (montador de
     times, batalha em turnos, ranking) e mostrou como cobrir cada receita.
  4. **Guia de configuração em 9 passos** (Node/Git, criar o projeto Next.js, instalar
     `@supabase/supabase-js` e `@supabase/ssr`, criar o projeto no Supabase, variáveis de ambiente,
     autenticação, SQL das tabelas e RLS, testar a PokéAPI, GitHub). A IA conferiu a documentação atual
     do Supabase para Next.js (chave publishable, `proxy.js` no Next 16, `getClaims()`).
  5. **Problemas encontrados na configuração:**
     - Na criação do projeto escolhi "recommended defaults", que instalou **TypeScript**. A IA
       apontou o erro (a disciplina usa JavaScript) e orientou a apagar a pasta e refazer com
       "customize settings" e TypeScript = No. A versão instalada foi o Next 16.
     - No Supabase, na criação do projeto, havia as opções "Enable Data API", "Grant API access" e
       "Enable RLS automatically": marquei as três e **não** conectei o GitHub.
     - No GitHub, tive dúvida em conectar o repositório local: a IA explicou `git branch -M main`,
       `git remote add origin` e `git push -u origin main`
  6. **Primeira versão do prompt-base.** Com o checklist cumprido, a IA gerou um prompt com
     Pokédex, times, arena e ranking (4 tabelas: `profiles`, `teams`, `team_members`, `battles`).
  7. **Ideias completas do jogo.** Antes de usar o prompt, descrevi em detalhes o que queria: só os 151
     da 1ª geração, inicial escolhido e os demais bloqueados; XP e níveis; runs contra NPCs com nível
     baseado no meu maior nível e chefe 5 níveis acima; dinheiro e loja de bolas (normal, great, ultra,
     master) e doces (10%, 20%, 35% de XP); captura dos Pokémon derrotados, com grupos fácil/médio/difícil;
     raridades (comum, raro, super raro, lendário) que dependem de quantos já foram capturados; sinergia
     de time de 6 que libera ginásios (8 ginásios, times escolhidos por mim, 3 NPCs + líder, insígnias);
     Elite 4 com bônus de +15 níveis para quem leva lendário; lendários só no fim; um modo admin para
     eu testar; e **todos os números ajustáveis** por mim.
  8. **Reformulação do projeto pela IA.** Sem fazer perguntas, a IA:
     - decidiu guardar os números ajustáveis em tabelas do banco (`game_config`, `items`,
       `pokemon_catalog`, `gyms`) editáveis numa página `/admin` (com `is_admin` só via SQL),
       em vez de fixos no código;
     - listou as 11 interpretações que assumiu (cada Pokémon como instância, evolução por nível, doce
       consumido no início da run, captura sem fuga, regras de sinergia, entre outras);
     - separou a página pública `/pokemon/[id]` (SSG) das partes pessoais (restritas) para não quebrar
       o SSG;
     - escreveu uma **migração SQL** que passou de 4 para 13 tabelas (com RLS e dados iniciais, como os
       ginásios e a Elite 4 já preenchidos);
     - reescreveu o prompt-base, agora com **11 etapas**, sendo que ao fim da etapa 8 os requisitos da
       disciplina já estão cumpridos e as seguintes são cortáveis;
     - avisou sobre a limitação de segurança (XP e dinheiro gravados pelo usuário sob RLS), que
       depois entrou no README.
  9. **Títulos de commits por etapa.** Pedi a lista de títulos (um commit por etapa) no padrão
     `tipo: descrição`:

     0. `chore: configura fundação com Supabase, proxy, config e layout raiz`
     1. `feat: adiciona autenticação com login, cadastro e logout`
     2. `feat: adiciona Pokédex com busca e filtro por nome e tipo`
     3. `feat: adiciona página de detalhe do Pokémon com SSG e loading`
     4. `feat: adiciona buscador client-side e API route da PokéAPI`
     5. `feat: adiciona escolha do inicial, meus Pokémon e CRUD de times`
     6. `feat: adiciona painel admin para configurações e ferramentas de teste`
     7. `feat: adiciona sistema de runs, batalha, XP, evolução e dinheiro`
     8. `feat: adiciona captura de Pokémon e loja de itens`
     9. `feat: adiciona sinergia, ginásios e insígnias`
     10. `feat: adiciona Elite 4, evento lendário e tela de jogo zerado`
     11. `feat: adiciona ranking, histórico e acabamento final`

     > Esses são os títulos **planejados** no Chat 1 (12 commits, de 0 a 11). Os títulos finais dos
     > 14 commits estão em [HISTORICO_COMMITS.md](HISTORICO_COMMITS.md). Por exemplo, o commit 8
     > acabou como "adiciona captura de Pokémon, loja de itens e troca durante batalhas", e os commits
     > 12 e 13 (TMs e Move Tutors) foram extras, depois do roteiro original.

- **Resultado:** [Projeto_com_roteiro_em_etapas.txt](Projeto_com_roteiro_em_etapas.txt) (requisitos da disciplina, regras do jogo,
  rotas, mapeamento das receitas 13-21, regras técnicas Supabase + Next 16 e roteiro em etapas) e a
  migração do banco, salva depois como `sql/chat1.sql`. O texto final do roteiro é o próprio
  prompt-base do projeto.

---

## Chat 2: Configuração e Etapas 0 a 7

Fluxo do chat: o primeiro prompt foi o [Projeto_com_roteiro_em_etapas.txt](Projeto_com_roteiro_em_etapas.txt) (gerado no Chat 1) junto
com o [Resumo receitas 13-21.txt](Resumo_receitas_13-21.txt), terminando em "Comece pela Etapa 0". Depois de testar cada
etapa, eu respondia só "ok" para a IA liberar a seguinte. Cada resposta trazia o caminho completo
de cada arquivo, uma explicação curta indicando a receita coberta e 2 a 4 itens para testar.

### Configuração do ambiente
- **Prompt(s):** o prompt-base do projeto (ver Chat 1), que dizia que Next.js, Supabase, banco e
  GitHub já estavam prontos, e terminava com "Comece pela Etapa 0". Depois, mensagens curtas
  relatando erros:
  - "deu esse erro: Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL" (e o conteúdo do `.env.local`);
  - "os nomes dos menus estão colados uns nos outros [...] e o ☰ não aconteceu nada clicando nele";
  - o conteúdo do `package.json`, quando a IA pediu.
- **O que a IA fez / o que eu ajustei:**
  - **URL do Supabase:** a IA explicou que o erro vinha do `.env.local`, não do código. Eu tinha colocado só o
    ID do projeto na variável. Corrigi para a URL completa (`https://<id>.supabase.co`) e reiniciei o servidor.
  - **Tailwind sem efeito:** a navbar aparecia sem estilo e o menu ☰ não abria. A IA diagnosticou que o
    Tailwind não estava carregando. Ela tinha presumido `@tailwindcss/postcss`, mas meu `package.json`
    tinha `@tailwindcss/turbopack`, e a IA admitiu que não conhecia bem essa integração. Ofereceu dois
    caminhos: recuperar o `next.config.mjs` original pelo Git ou trocar para a forma documentada. Escolhi
    trocar: `npm uninstall @tailwindcss/turbopack`, `npm install -D @tailwindcss/postcss` e criar
    `postcss.config.mjs`. Funcionou.

### Etapa 0 (Fundação) | commit 0
- **Prompt:** "Comece pela Etapa 0." (no fim do prompt-base).
- **Resumo da resposta:** utilitários Supabase (`client.js`, `server.js`, `proxy.js`), `proxy.js` na raiz
  ignorando `/pokemon/*`, `lib/auth.js` (`getUsuario`, `exigirUsuario`, `exigirAdmin` com `getClaims()`),
  `lib/config.js` (cache de 10 s, `limparCacheConfig`), `next.config.mjs` com `remotePatterns`, `Navbar`
  como Client Component, layout raiz, `globals.css` e uma home provisória. A decisão de arquitetura foi
  deixar a Navbar no navegador para o layout raiz não ler cookies e o SSG de `/pokemon/[id]` não quebrar.
- **Problemas e correções pedidas:** `.env.local` com a URL errada (só o ID) e Tailwind não aplicado
  (`@tailwindcss/turbopack` trocado por `@tailwindcss/postcss`). Detalhes em "Configuração do ambiente".

### Etapa 1 (Autenticação) | commit 1
- **Prompt:** "ok" (aprovando a Etapa 0 e pedindo a seguinte; a Etapa 0 foi testada junto com as correções acima).
- **Resumo da resposta:** Server Actions `cadastrar`, `entrar` e `sair` com validação no servidor
  e erros em português, `FormularioAuth` (inputs controlados e `isLoading`), páginas `/login` e `/cadastro`
  que redirecionam quem já está logado, e ajuste do logout da Navbar para usar a Server Action.
- **Problemas e correções pedidas:** nenhum reportado neste chat.

### Etapa 2 (Pokédex) | commit 2
- **Prompt:** "ok".
- **Resumo da resposta:** `lib/tipos.js`, `lib/pokemon.js`, `CartaoPokemon`, `app/pokedex/layout.js`
  com `<Form>` de `next/form` (permanece montado) e `app/pokedex/page.js` assíncrona com `searchParams`.
  Para logados, espécies não obtidas aparecem como silhueta.
- **Problemas e correções pedidas:** nenhum reportado.

### Etapa 3 (Detalhe do Pokémon / SSG) | commit 3
- **Prompt:** "ok".
- **Resumo da resposta:** `lib/pokemonDetalhe.js` (descrição, habilidades, golpes, stats e evolução,
  com 3 tentativas por requisição e evoluções fora dos 151 removidas), `EtiquetaTipo`, `AbasPokemon`,
  `app/pokemon/[id]/page.js` (`generateStaticParams` com 151, `dynamicParams = false`) e `loading.js`.
- **Problemas e correções pedidas:** nenhum reportado nesta etapa. Depois pedi para trocar a fonte dos
  golpes (ver Etapa 5).

### Etapa 4 (Buscador + Route Handler) | commit 4
- **Prompt:** "ok".
- **Resumo da resposta:** `lib/pokemonLista.js` (tipos obtidos de 18 consultas `/type/{tipo}`, em vez
  de 151), Route Handler `app/api/pokemon/route.js` (`nome` e `tipo` por query string),
  `BuscadorPokemon` (formulário em `memo`, busca em `useCallback`, `AbortController`) e página `/buscar`.
- **Problemas e correções pedidas:** nenhum reportado.

### Etapa 5 (Inicial, Meus Pokémon, Times) | commit 5
- **Prompt:** "ok".
- **Resumo da resposta:** `exigirInicial` (`lib/jogo.js`), `escolherInicial` (com desfazer se falhar),
  `salvarPersonalizacao`, CRUD de times (`criarTime`, `renomearTime`, `excluirTime`, `definirMembros`),
  `EscolherInicial`, `EditorPokemon`, `EditorTime`, `lib/golpes.js`, `lib/evolucao.js`, `lib/jogoRegras.js`
  e os layouts de `/meus-pokemon` e `/times`.
- **Problemas e correções pedidas:**
  - Antes de testar, pedi para **trocar a fonte dos golpes do Red/Blue para o Fire Red** (e, se não
    existisse, usar outro jogo da 3ª geração). A IA usou o grupo `firered-leafgreen`, com reserva em
    `emerald` e `ruby-sapphire`, escolhido uma vez por Pokémon, e avisou para apagar a pasta `.next`
    (cache) e regravar os golpes do inicial já criado.
  - Dúvida minha: linhas inseridas à mão em `pokedex_entries` não aparecem em `owned_pokemon` (e vice-versa).
    A IA explicou que é o esperado: são tabelas independentes, mantidas em sincronia pelo código das
    Server Actions, e sugeriu usar as ferramentas do admin ou um SQL para completar a Pokédex.

### Etapa 6 (Admin) | commit 6
- **Prompt:** "ok".
- **Resumo da resposta:** layout `/admin` com `exigirAdmin`, `app/actions/admin.js` (cada action confere
  `is_admin` de novo), editores de `game_config` (agrupado), `items`, `pokemon_catalog` (com classificação
  automática em `lib/classificacao.js`) e `gyms` (JSON de treinadores validado), e ferramentas de teste
  (dinheiro, sinergia, nível, liberar Pokémon, insígnias e reset).
- **Problemas e correções pedidas:** nenhum reportado neste chat.

### Etapa 7 (Run, batalha, XP, evolução, dinheiro) | commit 7
- **Prompt:** "ok".
- **Resumo da resposta:** `lib/tabelaTipos.js`, `lib/batalha.js` (stats, dano, turno), `lib/runs.js`
  (times, recompensas, evolução), `app/actions/run.js` (`iniciarRun`, `executarTurno`, `proximoNpc`,
  `escolherEvolucao`, `desistirRun`, `finalizarRun`), `IniciarRun`, `TelaBatalha` e `app/run/page.js`.
  O estado fica em `runs.state` com versão (*compare-and-swap*, para não aplicar turno nem XP em dobro).
  Cura total entre NPCs, XP e dinheiro gravados a cada NPC vencido, e `struggle` para quem não tem golpe de dano.
- **Problema encontrado ao testar:** nenhum reportado neste chat.
#### Transição para a aba Projetos do Claude (fim da Etapa 7)

- **Motivo:** o chat tinha ficado muito longo e cada nova etapa reenviava todo o histórico, consumindo
  quase toda a cota diária de tokens. Eu mesmo montei um plano de migração, mandei para a IA em um arquivo
  (`Resumo de Contexto e Estratégia de Continuação Projeto.md`) e perguntei se faltava algo e como fazer.
  Meu plano previa: arquivo de requisitos, roteiro das etapas, `package.json` e um `codigo_atual.txt` com as
  pastas `app`, `components` e `lib`; comandos para Windows e Linux; instruções personalizadas do projeto;
  e o ciclo de regerar o arquivo a cada etapa.
- **Avaliação da IA:** a abordagem é boa, porque num chat novo dentro do Projeto o contexto é só o
  conhecimento fixo mais a conversa curta (sem prometer um valor exato de economia). Mas apontou lacunas e erros.
  - **Faltava no pacote:**
    - o [Resumo receitas 13-21.txt](Resumo_receitas_13-21.txt) (convenções que o projeto deve seguir);
    - os arquivos da raiz fora das pastas (`proxy.js`, `next.config.mjs`, `postcss.config.mjs`, `jsconfig.json`, `package.json`);
    - o **esquema real do banco e as políticas RLS**, porque a loja e a captura escrevem em `inventory`, `profiles` e `runs`, e erros de RLS seriam os mais prováveis;
    - um arquivo de **notas com as decisões**, já que o código mostra o *quê*, mas não o *porquê*.
  - **Não enviar o `.env.local`** (tem a chave). Basta listar os nomes das variáveis nas notas.
  - **Problemas nos meus comandos:** o PowerShell gravava o caminho absoluto (`C:\Users\...`), que gasta
    tokens e confunde, e o `head -n 1000` do Linux **corta** arquivos com mais de 1000 linhas.
  - **Riscos:** se o conhecimento do projeto ficar grande, o Claude pode buscar trechos em vez de ler tudo
    e "não ver" algum arquivo (por isso a primeira mensagem pede uma confirmação); pequenas mudanças não
    precisam de arquivo completo; e caçadas longas de erro devem ir para outro chat.
- **Passo a passo adotado (Linux):**

  **1. Gerar o `codigo_atual.txt`** na raiz do projeto, incluindo os arquivos da raiz e usando `cat`
  (sem cortar arquivos):
  ```bash
  for f in proxy.js next.config.mjs postcss.config.mjs jsconfig.json package.json $(find app components lib -type f ! -regex '.*\.\(png\|jpg\|jpeg\|gif\|webp\|ico\)' | sort); do [ -f "$f" ] && { echo; echo "--- ARQUIVO: $f ---"; cat "$f"; }; done > codigo_atual.txt
  ```

  **2. Ignorar no Git.** Acrescentei ao `.gitignore`, para o arquivo não subir ao GitHub:
  ```
  codigo_atual.txt
  ```

  **3. Gerar o esquema do banco.** No Supabase, em *SQL Editor*, rodei as duas consultas abaixo e copiei
  os resultados para o arquivo [banco_schema.md](banco_schema.md):
  ```sql
  -- Colunas
  select table_name, column_name, data_type, is_nullable, column_default
  from information_schema.columns
  where table_schema = 'public'
  order by table_name, ordinal_position;
  ```
  ```sql
  -- Políticas RLS
  select tablename, policyname, cmd, qual, with_check
  from pg_policies
  where schemaname = 'public'
  order by tablename, cmd;
  ```

  **4. Criar o [notas_do_projeto.md](notas_do_projeto.md) inicial** (a "memória" do projeto entre chats):
  ```md
  # Notas do projeto PokéArena

  ## Estado
  Etapas 0 a 7 prontas e testadas. Faltam 8 (captura+loja), 9, 10 e 11.
  Variáveis do .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
  Tailwind v4 via @tailwindcss/postcss (postcss.config.mjs). Next 16: proxy.js, params/searchParams são Promises.

  ## Decisões de modelagem
  - owned_pokemon.xp = XP acumulado DENTRO do nível atual (zera ao subir).
  - owned_pokemon.moves = slugs da PokéAPI; ability = nome da habilidade.
  - Golpes vêm do Fire Red (firered-leafgreen > emerald > ruby-sapphire), só level-up e com power.
  - Navbar é Client Component (lê sessão no navegador) para manter /pokemon/[id] como SSG; proxy.js ignora /pokemon/*.
  - Páginas do jogo usam exigirInicial() (lib/jogo.js); admin usa exigirAdmin() + admin() nas actions.
  - getConfig/getItens têm cache de 10 s; limparCacheConfig() após salvar no admin.

  ## Run (Etapa 7)
  - Só 1 run por usuário com status 'active' ou 'capture'.
  - runs.state (JSON): versao (compare-and-swap), fase ('luta'|'entre'|'fim'), membros (ids owned),
    tamanhoTime (tamanho do time no início, usar na sinergia), jogador/inimigo (combatentes), ativoJ/ativoI,
    npcNome/npcNivel/chefe, premio, pendentes (evoluções com escolha), log.
  - runs.defeated = [{ pokemonId, nivel, capturado:false }]. Etapa 8 deve marcar capturado:true.
  - Cura total entre NPCs; XP e dinheiro gravados a cada NPC vencido (perder mantém o já ganho).
  - Fim da run (vitória/derrota/desistência) => status 'capture'; finalizarRun => 'finished'.
  - Pokémon sem golpe de dano usa 'struggle'. Doce é consumido ao iniciar.

  ## Pendências conhecidas
  - /captura/[runId] ainda dá 404 (Etapa 8). Sinergia, ginásios, Elite 4, evento lendário e ranking ainda não existem.
  - O dinheiro na navbar só atualiza ao trocar de rota.
  ```

  **5. Montar o Projeto no Claude.** Criei um Projeto novo e adicionei, em *Project knowledge*, estes
  cinco arquivos: `codigo_atual.txt`, [banco_schema.md](banco_schema.md), [notas_do_projeto.md](notas_do_projeto.md), o arquivo de requisitos
  com o roteiro das etapas [Projeto_com_roteiro_em_etapas.txt](Projeto_com_roteiro_em_etapas.txt) e o [Resumo receitas 13-21.txt](Resumo_receitas_13-21.txt).

  **6. Instruções do Projeto** (campo *Instructions*): o texto completo é o **prompt-base** mostrado
  mais abaixo, na seção do Projeto Claude, então não é repetido aqui.

  **7. Ideia para o primeiro chat dentro do Projeto (Etapa 8).** Abrir um chat novo e enviar:
  > Antes de começar, confirme em uma linha que você leu lib/runs.js e app/actions/run.js do
  > codigo_atual.txt. Depois faça a Etapa 8 (Captura + Loja).

  Se a IA não confirmasse, o conhecimento estaria grande demais, e eu reduziria o `codigo_atual.txt`
  (excluindo o admin) antes de reenviar.

- **Ciclo a repetir a cada etapa (da 8 em diante):**
  1. Testar a etapa no VS Code. Ao validar, colar no [notas_do_projeto.md](notas_do_projeto.md) as notas novas que a IA
     gerou (5 a 8 linhas) e atualizar a seção "Estado".
  2. Rodar de novo o comando do passo 1 para gerar um `codigo_atual.txt` atualizado.
  3. No Projeto, **apagar** o `codigo_atual.txt` antigo e subir o novo, junto com o [notas_do_projeto.md](notas_do_projeto.md)
     atualizado. Se a etapa mexeu no banco, regerar também o [banco_schema.md](banco_schema.md) (passo 3).
  4. Abrir um **chat novo** dentro do Projeto para a próxima etapa.
  5. Em caso de erro difícil, não alongar o chat da etapa: abrir outro e colar só o erro e o arquivo envolvido.
- **Ajustes pedidos depois (golpes na run, NPC esperto etc.), feitos no P1 (chat 1 do projeto), já dentro do Projeto:**
  1. **Pergunta sobre duas melhorias.** Primeira mensagem do chat (prompt-base + pedido):
     > Antes de começar, confirme em uma linha que você leu lib/runs.js e app/actions/run.js do codigo_atual.txt. Depois ainda na etapa 7 que eu testei, eu queria saber, se tem como fazer essas 2 coisas (se elas forem ser feitas nas próximas etapas diga e não faça agora):
     > pokemon aprender golpe durante a run, exemplo: charmander subiu do level 12 para o 13 na run, no level 13 ele aprende metal claw, aparecer uma opção para equipar ja na run e se fosse em uma situação em que ja tivesse os 4 golpes mostrar a opção de substituir algum dos 4 ou de não substituir
     > fazer os pokemon que tem golpes que tem vantagem sobre o outro usar eles, por exemplo eu estava de charmander contra um squirtle e ele não usou um golpe de agua, por mais que ele ja tivesse passado do level que aprende o golpe de agua, ele ficou so usando tackle, (se for muito complicado fazer pode deixar do jeito que está)

     **Resposta:** a IA confirmou a leitura dos dois arquivos e disse que as duas coisas eram possíveis e **não** estavam previstas nas etapas 8 a 11, sem implementar nada. **Erro da IA:** no segundo ponto, ela entendeu que quem não usava o golpe de água era o meu Charmander.
  2. **Pedido de implementação e correção do mal-entendido:**
     > vamos ajustar a etapa 7, colocar essa parte de aprender os golpes durante a run e essa parte dos golpes efetivos e do exemplo que eu dei você entendeu errado, quem não usou o golpe mais efetivo em mim foi o npc, eu era o charmander e o npc era o squirtle, então faça isso ai que você falou de usar uma escolha que prefira o golpe com maior dano esperado

     **Resposta:** SQL com a chave `npc_best_move_chance` em `game_config` (salvo em `sql/p1.sql`); em `lib/batalha.js`, `escolherGolpeNpc` (maior dano esperado com `calcularDano`, empates sorteados, `100 - chance`% de sorteio livre); em `lib/golpes.js`, `golpesEquipados` e `resumirGolpe`; em `lib/runs.js`, `aplicarXp` gera `golpesPendentes`; em `app/actions/run.js`, a action `escolherGolpe` (equipar, substituir ou ignorar, validada no servidor) e o bloqueio de `proximoNpc`; em `TelaBatalha`, o `CartaoNovoGolpe`. Também entregou 4 itens de teste e as notas novas.
  3. **Erro de build ao iniciar a run:**
     > fui iniciar a run e deu: Build Error: the name `golpesEquipados` is defined multiple times (./app/actions/run.js:19:10) [...] o import de cima está assim se o erro for por causa dele: (import de @/lib/runs com `golpesEquipados` e `resumirGolpe` dentro)

     **Causa e correção:** a instrução da IA para o import ficou ambígua e as duas funções acabaram importadas de `@/lib/runs` (onde não existem) e de `@/lib/golpes`. A IA assumiu o erro e mandou deixar só o import de `@/lib/golpes`.

---

## Projeto Claude: Aba Projeto do Claude (Etapas 8 em diante)

Cada etapa abaixo foi feita em um chat novo dentro do Projeto: **P1** (ajustes da etapa 7 e etapa 8),
**P2** (etapa 9), **P3** (etapa 10), **P4** (etapa 11), **P5** (commit 12), **P6** (commit 13) e **P8** (commit 14). O **P7** fez a documentação final e seus ajustes.

Neste chat o projeto já tinha arquivos anexados (requisitos, resumo das receitas, [notas_do_projeto.md](notas_do_projeto.md),
[banco_schema.md](banco_schema.md) e `codigo_atual.txt`). Cada pedido seguia este **prompt-base**:

> Projeto Next.js (App Router, JavaScript, Tailwind v4, Supabase) da disciplina de Programação Web,
> "PokéArena". Responda sempre em português do Brasil.
> Leia os arquivos do projeto antes de gerar código: requisitos e roteiro de etapas, convenções das
> receitas 13-21, notas_do_projeto.md, banco_schema.md e codigo_atual.txt.
> Regras: entregue SÓ a etapa pedida; para cada arquivo, o caminho completo. Arquivo novo ou muito
> alterado: código completo. Pequena alteração em arquivo existente: trecho "troque X por Y". Não
> repita arquivos que não mudaram. Explicação de no máximo 2-3 linhas por arquivo, indicando a
> receita coberta. Sem TypeScript e sem bibliotecas novas (avise antes). Se precisar de um arquivo
> que não está no codigo_atual.txt, peça pelo nome. Nenhum número do jogo fica fixo no código: leia
> de game_config/items. Ao fim, liste 2-4 itens para testar e 5-8 linhas de notas novas para eu
> acrescentar ao notas_do_projeto.md.

Ao fim de cada etapa, a IA devolvia notas novas que eram acrescentadas ao [notas_do_projeto.md](notas_do_projeto.md)
(esse arquivo funciona como a "memória" do projeto entre chats).

### Etapa 8 (Captura + loja) | commit 8
- **Prompt específico:** "vamos para a etapa 8" (as regras de formato vinham do prompt-base, e o chat já tinha o [notas_do_projeto.md](notas_do_projeto.md) atualizado com os ajustes da Etapa 7).
- **Resumo da resposta:** sem SQL novo. Entregou `lib/captura.js` (chance = min(100, taxa × valor da bola), usada no servidor e no cliente), a Server Action `tentarCaptura` (consome a bola com checagem da quantidade, grava a run com trava de versão, cria o Pokémon e registra na Pokédex, devolvendo a bola se algo falhar), a página `/captura/[runId]` com `PainelCaptura` (grupos por dificuldade e chance visível, `memo` e `useCallback`), a Server Action `comprarItem` (preço lido no servidor, débito com trava no saldo), `/loja` com o componente `Loja` e a escuta do evento `pokearena:perfil` na Navbar. Ao fim, a IA avisou que os requisitos da disciplina já estavam cumpridos e entregou itens de teste e notas novas.
- **Problemas e correções pedidas:** nenhum erro de build nesta etapa. Os problemas apareceram ao jogar e geraram os ajustes abaixo.
- **Ajustes pedidos (troca, impasse, redirects):**
  > antes de continuar tem algumas coisas que eu identifiquei e que precisam mudar:
  > O botão da tela inicial "Começar a Jogar" não está fazendo nada ele era pra levar você para a aba de run
  > Quando seleciona o inicial ou toda vez que vai começar uma nova run, aparece uma mensagem por milisegundos que é "Falha de conexão ou tempo esgotado. Tente novamente.", mas sempre funciona normal a run e a escolha do inicial
  > Quero adicionar a opção de trocar de pokemon durante a run quando você tiver 2 ou mais pokemon no time, isso vai facilitar o jogo e vai deixar melhor, pra quando eu tiver com o meu pokemon de fogo contra um de agua eu poder trocar para evitar que ele morra e voltar para a vantagem
  > Outro problema que eu detectei é, se eu estou com um pokemon fantasma que só tem golpe fantasma e caio contra um pokemon do tipo normal que só tem golpe do tipo normal, eu vou ter que desistir da run, porque nenhum causa dano no outro, quando isso acontecer de nenhum conseguir causar dano no outro troque para que eles ataquem com "Struggle"
  > Na parte de captura, mostrar uma legenda verde dizendo "ja capturado" para os pokemon que ja foram capturados

  **Resposta da IA, item a item:**
  1. *Botão da Home:* causa = ia para `/cadastro`, que redireciona logado para a Home. Agora `app/page.js` lê a sessão: logado vai a `/run`, deslogado a `/cadastro`.
  2. *Falso "Falha de conexão":* causa = `redirect()` dentro da Server Action chamada num `try/catch` do cliente. `iniciarRun` e `escolherInicial` passaram a devolver `{ ok: true }` e o cliente faz `router.push`.
  3. *Troca de Pokémon:* `simularTroca`, action `trocarPokemon` e `PainelTroca`. A troca gasta o turno (o inimigo ataca quem entra), e, ao desmaiar, entra o primeiro Pokémon vivo.
  4. *Impasse:* `impasse()` detecta a imunidade mútua e os dois usam Struggle (sem tipo e sem STAB); `golpeEsforco` exportada; aviso amarelo na tela. `lib/batalha.js` foi reescrito por inteiro.
  5. *"Já capturado":* legenda verde para espécies que já estão na Pokédex. A IA avisou que interpretou "já capturado" assim.
- **Observação:** o aviso de falso erro foi tratado só em `iniciarRun` e `escolherInicial`; a IA comentou que `FormularioAuth` e `FormularioNovoTime` teriam a mesma causa se mostrassem o aviso.

### Etapa 9 (Sinergia, ginásios, insígnias) | commit 9
- **Prompt específico:** o prompt-base do Projeto, seguido de:
  > Antes de começar, confirme em uma linha que você leu lib/runs.js e app/actions/run.js do codigo_atual.txt. Depois faça a Etapa 9
- **Resumo da resposta:** a IA confirmou a leitura e entregou `lib/fimRun.js` (`prepararFim`: sinergia e insígnia, gravação só depois de salvar a run), a Server Action `iniciarGinasio` (ginásio = run `kind 'gym'`, treinadores copiados para `runs.state.treinadores`), `/ginasios` com `PainelGinasios` (`memo` e `useCallback`), `montarLutaTreinador` em `lib/runs.js`, as seis trocas em `app/actions/run.js` para chamar `prepararFim`, o ajuste do `TelaBatalha` (rótulo do treinador, `fimInfo` e botão "Concluir") e a regra de captura só para run normal. Ao fim, trouxe 4 itens de teste e as notas novas. Nesta primeira entrega a sinergia ficava em `profiles`.
- **Problemas e correções pedidas:** nenhum erro de build reportado. Os problemas vieram dos testes e geraram os ajustes abaixo.
- **Ajustes pedidos (sinergia por time, moveset forte, tiers de raridade, sequência de ginásios):**

  **1. Moveset dos líderes e sinergia por time**
  > coisas para mudar nessa etapa 8:
  > Se eu adicionar pokemon para lideres de ginasio e da elite 4 os golpes deles vão vir corretos? por exemplo adicionar um pokemon de lv muito alto ele vai vir com os golpes iniciais/os 4 primeiros que ele aprende? ou vai ser escolhido os golpes que tem mais dano? por exemplo ele aprende um 5° golpe de dano no lv 58 e esse golpe da mais dano que os anteriores, vai vir com esse golpe ja equipado? eu quero que o moveset seja os golpes mais fortes que ele pode aprender, porque tambem pretendo implementar TMs depois de concluir todas as etapas
  >
  > Mostrar uma barra mostrando a sinergia do time na aba times no cartãozinho do time e na aba run onde você pode escolher o time, mudar um pokemon do time reseta a sinergia, a sinergia só é ganha quando você derrota o chefe da run, ou seja derrotar os 5 npc

  **Resposta:** a IA entendeu que "etapa 8" era a 9. Explicou que os treinadores **não** vinham com os 4 mais fortes (`golpesDeDano` devolvia todos os golpes até o nível, e o inimigo sorteava entre eles) e criou `golpesMaisFortes` (4 de maior poder), aplicado também aos NPCs normais. Para a sinergia: SQL `teams.synergy_points`, `BarraSinergia` em `/times`, `/run` e `/ginasios`, reescrita de `fimRun.js` (só vitória sobre o chefe, time de 6 e time igual ao da run), zerar em `definirMembros` ao mudar o conjunto de Pokémon, `iniciarGinasio` lendo a sinergia do time e ajuste da ferramenta de sinergia do admin.

  **2. Admin, aviso de troca, tiers e ginásios em sequência**
  > coisas pra mudar antes de seguir:
  > A parte de dar pontos de sinergia pelo admin não está funcionando ela não aumenta a sinergia em nenhuma aba
  >
  > Exibir uma mensagem avisando que seus pontos de sinergia serão zerados, quando você tiver pontos de sinergia com o time e for trocar um membro
  >
  > Depois de conseguir 10 especies começam a lotar de pokemon raros que são muito fortes pelo status deles serem mais altos, o que da pra fazer pra resolver é adicionar um novo tier que seria o muito comum, que viria antes do comum, adicionar que para pokemon de certo tier aparecer tem que ter 2 condições, ter um certo numero de registros na pokedex e o seu pokemon com mais level do grupo passar do level X, deixar mexer com esses numeros no admin, que no momento não tem essa opção, e adicionar tambem a opção de controlar a chance do npc ter o pokemon do tier X a partir das 2 condições que eu falei.
  >
  > Mudar que para enfrentar o ginasio 2 você precisa do nivel de sinergia e da insignia do ginasio 1, e assim por diante, para o ginasio 3 voce precisa da sinergia e da insignia do ginasio 2, ja que pra conseguir a do ginasio 2 precisa da do ginasio 1

  **Resposta:** SQL (as duas rodadas desta etapa, salvas em `sql/p2.sql`) que recria a restrição de `rarity` (aceitando `very_common`) e cria as chaves de `game_config` do grupo "Raridade dos NPCs"; `definirSinergia` reescrita (filtra por `user_id`, confere as linhas atualizadas e permite escolher o time) com seletor de time em `FerramentasTeste`; `EditorTime` com aviso amarelo e `confirm` ao salvar; `lib/raridade.js` (duas condições por tier e pesos por tier) e `montarTimeNpc` reescrito; checagem da insígnia anterior em `iniciarGinasio` e ✓/✗ nos cartões de `/ginasios`. Entregou também 4 itens de teste e as notas novas.
- **Problemas e correções pedidas:**
  - Os pedidos citavam "etapa 8" em vez de 9; a IA entendeu pelo contexto.
  - Mudei a regra da sinergia depois da primeira entrega (de `profiles` para `teams`), o que gerou retrabalho.
  - A sinergia do admin "não funcionava". A IA levantou uma hipótese (filtro do `update` comparando o id do time com o id do usuário), mas avisou que não tinha como confirmar só pelo código. O teste passou depois da correção.

### Etapa 10 (Elite 4, evento lendário, jogo zerado) | commit 10
- **Prompt específico:** o prompt-base do Projeto, seguido de:
  > Antes de começar, confirme em uma linha que você leu lib/runs.js e app/actions/run.js do codigo_atual.txt. Depois faça a Etapa 10
- **Resumo da resposta:** a IA confirmou a leitura e entregou `lib/elite.js` (insígnias, lendários do catálogo, nível da Elite 4 e elegibilidade do evento), a página `/elite-quatro` com `PainelElite` (checklist de requisitos, escolha do time, nível dos adversários e botão de desafio, com `memo` e `useCallback`), `iniciarEliteQuatro` em `app/actions/ginasios.js` (compartilhando `iniciarDesafio` com os ginásios), o sorteio do evento lendário em `iniciarRun` e a troca do último Pokémon do chefe em `montarLuta`, a página `/jogo-zerado` e `finalizarRun` devolvendo `{ ok, zerado }`, com os ajustes em `TelaBatalha`, `PainelCaptura`, `fimRun.js` e `Navbar`. Ao fim, trouxe 4 itens de teste e as notas novas. Nenhum SQL era necessário nesta primeira entrega.
- **Problemas e correções pedidas:**
  - A IA incluiu um aviso de que `darDinheiro` em `app/actions/admin.js` estaria com o trecho final trocado. O `codigo_atual.txt` mostra o código correto, então o aviso estava errado e foi ignorado.
  - Os demais problemas vieram dos testes e geraram os ajustes abaixo.
- **Ajustes pedidos (sinergia decimal, perda por troca, ordem dos NPCs):**
  > mudanças antes de ir para a proxima etapa:
  > Mudar a parte de sinergia, em vez de zerar a sinergia quando mudar um pokemon do time diminuir 2 de sinergia a cada pokemon trocado ou removido, por exemplo se eu tenho 10 e tiro um vai pra 8, se eu tiro outro cai mais 2 e vai para 6 e assim por diante, assim fica menos punitivo
  >
  > tem diferença de dano do golpe fisico para o especial? por exemplo um krabby que tem muito mais stats de atack do que special atack, se ele usar um golpe  de 40 de poder que é especial ele vai dar menos dano do que usar um golpe com o mesmo poder fisico? se não é assim implemente isso, se ja é não precisa fazer nada
  >
  > Adicionar uma ordem, deixar os pokemon mais fortes para o final nas run contra os npc normais, da pra saber o mais forte pelo stats total dele
  >
  > mudar o poder do struggle para 10
  >
  > tem um bug que se eu mudar a sinergia por run pra 0,5 a barra nunca sai de 0, acredito que só funciona com valores inteiros
  >
  > depois de escolher o inicial jogar para a pagina de run, e não para a pagina de meus pokemon, na aba de run mostrar 2 botões extras, um de alterar time que te leva para a aba times, e outro de ver seus pokemon, que te leva para aba meus pokemon

  **Resposta da IA, item a item:**
  1. *Perda de 2 de sinergia por Pokémon:* `definirMembros` conta os removidos ou trocados e tira `synergy_loss_per_swap` de cada um (mínimo 0). Só adicionar ou reordenar não custa. `EditorTime` ganhou a prop `perdaPorTroca`, o aviso amarelo e o `confirm` com os valores novos, e os textos de `/times` e `/ginasios` foram atualizados. O valor 2 vem de `game_config`, não do código.
  2. *Dano físico x especial:* a IA verificou que `calcularDano` já usa Atk/Def para golpes físicos e Sp.Atk/Sp.Def para especiais, pela `damage_class`. Não fez nenhuma alteração.
  3. *Mais fortes por último:* `montarTimeNpc` ordena o time do NPC pelo total de stats base, crescente. A IA avisou que interpretou "ordem" como a ordem dentro do time e perguntou se era isso.
  4. *Struggle com poder 10:* em vez de fixar o número, criou `struggle_power` em `game_config` (valor 10) e fez `golpeEsforco()` ler a chave.
  5. *Barra de sinergia presa em 0:* a IA apontou a causa na coluna `teams.synergy_points` ser `int` (o `update` com 0,5 era recusado, com o erro só no log do servidor) e entregou o SQL `numeric(6,2)`, o arredondamento em `fimRun.js` e `BarraSinergia` com `toLocaleString`.
  6. *Fluxo após o inicial:* `EscolherInicial` e `/iniciar` passaram a ir para `/run`, e a tela "Nova run" ganhou os botões "Alterar time" e "Ver meus Pokémon".
  Entregou também o SQL (`sql/p3.sql`: alteração da coluna e as chaves `synergy_loss_per_swap` e `struggle_power`), 4 itens de teste e as notas novas.
- **Observação:** no ajuste 1, a regra mudou em relação à Etapa 10 (que zerava a sinergia ao trocar membros), o que exigiu mexer em `definirMembros`, `EditorTime` e na página `/times/[id]`.

### Etapa 11 (Ranking, histórico, acabamento) | commit 11
- **Prompt específico:** o prompt-base do Projeto, seguido de:
  > Antes de começar, confirme em uma linha que você leu lib/runs.js e app/actions/run.js do codigo_atual.txt. Depois faça a Etapa 11
- **Resumo da resposta:** a IA confirmou a leitura e explicou por que havia SQL nesta etapa (a policy `runs_own` impede somar as vitórias de todos). Entregou `sql/ranking.sql` (view `ranking_jogadores`), `/ranking` com `SubMenuRanking` e ordenação por `searchParams`, `/ranking/historico` paginado, `app/not-found.js`, `app/error.js`, `app/loading.js`, a Home com a seção "Como funciona", o `globals.css` com foco visível e `prefers-reduced-motion` e o `README.md` final com o mapa das receitas e a limitação de segurança. Ao fim, trouxe 4 itens de teste e as notas novas.
- **Problemas e correções pedidas:** nenhum erro de build reportado e nenhum pedido de ajuste neste chat.
- **Observação:** a Etapa 11 foi a última do roteiro original. Depois dela vieram os extras (TMs, efeitos de golpes, tutores e status), feitos nos chats P5 e P6.

### Extras: TMs, efeitos de golpes, tutores, status | commits 12 e 13

Estes extras foram feitos depois do roteiro original, em dois chats do Projeto: o **P5** (commit 12:
ajustes finais, TMs, efeitos de golpes e TMs restantes) e o **P6** (commit 13).

#### P5: Ajustes finais, TMs e efeitos de golpes | commit 12
- **Prompt específico (1ª mensagem):** o prompt-base do Projeto (sem o pedido de "confirme em uma linha
  que você leu...") seguido de:
  > Ajustes finais + adicionando os TMs:
  > na aba de buscar pokemon depois de clicar em um pokemon a opção de voltar ta voltando para pokedex, era pra voltar para a aba buscar
  >
  > Adicionar os TMs, adicionar uma aba quando clicar no pokemon para ver os detalhes, dos golpes por TM que ele aprende, os TMs vão ser vendidos na loja, por serem muitos acho melhor criar uma aba dentro da loja para exibir os TMs, adicionar uma aba especifica na parte de admin para alterar o preço dos TMs ja que são muitos
  >
  > é muito complexo adicionar os efeitos dos golpes? por exemplo self destruct o pokemon morre, double kick da o dano duas vezes, fury swpes e fury atack tem chance de atacar varias vezes, quick atack tem prioridade e sempre vai atacar primeiro se o outro não usar um golpe com prioridade tambem, etc, se for muito complicado fazer isso pode deixar do jeito que ta
- **Resumo da resposta:** a IA respondeu que os efeitos não eram muito complexos e implementou prioridade
  (Quick Attack), vários acertos (Double Kick, Fury Swipes, Fury Attack, Bullet Seed) e autodestruição
  (Self-Destruct, Explosion), lendo `priority` e `meta.min_hits`/`max_hits` da PokéAPI. Ficaram de fora recuo,
  drenar HP, status, golpes de 2 turnos e recarga, e por isso Hyper Beam, Solar Beam, Dig e Focus Punch ficaram
  fora das TMs. Entregou:
  - `sql/tms.sql` (`tm_catalog` e `user_tms`, com RLS e preços iniciais das 24 TMs de dano do Fire Red);
  - `NavegacaoPokemon` (Client Component dentro de `Suspense`, lendo `?de=buscar`, para o voltar do
    buscador sem perder o SSG de `/pokemon/[id]`);
  - `lib/tms.js` (golpe → TM, `tmsDoJogador`, `golpesDeTmPossuidos` e `detalhesDosGolpesTm`);
  - `lib/golpes.js` reescrito (`golpeDaPokeApi`, `efeitosDoGolpe`, `golpesDeDano`/`golpesEquipados` com `extras`);
  - `lib/batalha.js` reescrito (ordem por prioridade, vários acertos, autodestruição, empate final como vitória
    do jogador, NPC que só se autodestrói no sorteio aleatório);
  - a aba "Golpes por TM" em `AbasPokemon`;
  - a loja com aba de TMs (`app/loja/layout.js`, `SubMenuLoja`, `/loja/tms`, `LojaTms`, `comprarTm`);
  - o admin com `/admin/tms` (`EditorTms` com "aplicar o mesmo preço aos visíveis" e `salvarPrecosTms`).

  Também listou as decisões que tomou: TM comprada uma vez e permanente, só TMs de dano, sorteio uniforme
  de acertos. Fechou com 4 itens de teste e as notas novas.
- **Problemas e correções pedidas:** o primeiro problema apareceu ao testar, e os outros dois foram novos
  pedidos meus.

  **1. Golpes por nível sumiram**
  > implementei as mudanças testei e aqui estão as coisas que precisam mudar:
  > Os golpes por nivel não estão mais mostrando nada, em nenhum pokemon em nenhuma aba, nem em pokedex, nem em buscador, nem em meus pokemon.

  **Resposta:** a IA **não conseguiu apontar uma causa única** pelo código que tinha entregue. Levantou duas
  hipóteses: uma das trocas manuais em `pokemonDetalhe.js` ou `AbasPokemon.js` aplicada no lugar errado, ou
  um erro silencioso na montagem das TMs. Como correção, reescreveu os dois arquivos **por inteiro** e isolou
  `montarTms` em `try/catch` (se falhar, devolve `[]` e não afeta os golpes por nível). Pediu o erro do
  terminal ou do console caso continuasse vazio. Após colar os arquivos o problema foi resolvido.

  **2. Efeitos avançados e TMs restantes**
  > adicionar os efeitos para funcionar certo os golpes de recuo, drenar HP, golpes de 2 turnos e recarga. E adicionar os TMs que tem esses golpes que ficaram de fora.

  **Resposta:**
  - `sql/tms_extras.sql` com TM01 Focus Punch, TM15 Hyper Beam, TM22 Solar Beam e TM28 Dig, e as 4 linhas em `TM_POR_GOLPE`.
  - Recuo e dreno vêm de `meta.drain` da PokéAPI (positivo é dreno, negativo é recuo, em % do dano causado).
  - Golpes de 2 turnos e de recarga ficam em listas por nome em `lib/golpes.js`, porque a PokéAPI não os marca.
  - Fly e Dig deixam o usuário fora de alcance durante a carga.
  - Focus Punch falha se o usuário perder HP antes de agir. A prioridade -3 vem da PokéAPI.
  - Trocar de Pokémon cancela carga e recarga.
  - Dream Eater funciona como dreno comum, porque não há status de sono.
  - O NPC divide o dano esperado por 2 em golpes de 2 turnos ou de recarga.
  - `lib/golpes.js` e `lib/batalha.js` foram reescritos por inteiro, `simplificar` em `lib/runs.js` foi trocada e `TelaBatalha` ganhou os badges "carregando", "fora de alcance" e "recarregando", além do botão "Continuar" quando o jogador está carregando ou recarregando.
  - Nenhuma Server Action precisou mudar.
- **Observação:** os dois pedidos citam o ajuste como "etapa" sem número; a IA entendeu pelo contexto que eram
  extras depois da Etapa 11.

#### P6: Move Tutors, acertos animados, golpes de status | commit 13
- **Prompt específico (1ª mensagem):** o prompt-base do Projeto (sem o pedido de "confirme em uma
  linha que você leu...") seguido de:
  > Pra finalizar mesmo agora, as ultimas coisas que eu quero implementar:
  > Em golpes que acertam mais de uma vez dar um delay para mostrar cada acerto e a barra de vida diminuindo a cada acerto em vez de ja descontar de uma vez da vida
  > Adicionar os HMs como TMs na lista de TMs, adicionar golpes de Move Tutors, a ideia é a mesma dos TMs, ele vão ter uma aba especifica mostrado quando você clica no pokemon igual aos por nivel e TMs, de resto tudo igual aos TMs, a diferença é que pra conseguir comprar eles vai ser nescessario atingir quantidade de pokemon na pokedex e insignias.
  > Adicionar golpes que não tem poder e causam status como sono, queimadura, poison, paralizar, confusão, congelamento, os golpes como flamethrower e parecidos podem causar queimadura, golpes eletricos como thunder podem causar paralisia, golpes como blizzard podem congelar, golpes como Sludge podem deixar envenenado, golpes como dream eater agora precisam que o adversario estejam dormindo para funcionar, etc
  > Os status funcionam, paralisia tem a chance de deixar o pokemon sem atacar, queimadura vai descontando da vida, poison tambem vai descontando da vida, etc.
- **Resumo da resposta:** a IA entregou as três partes numa única rodada, na ordem SQL, núcleo,
  batalha, telas, loja e admin:
  - **SQL `sql/status_hm_tutores.sql`:** chaves `status_*` em `game_config`, HMs 101 a 107 e Toxic em
    `tm_catalog` (removendo CHECKs antigos), tabelas `tutor_catalog` e `user_tutors` com RLS e 11 golpes
    de tutor com preço e requisitos iniciais.
  - **Núcleo:** `lib/status.js` (novo) e `lib/golpes.js`, `lib/tms.js` e `lib/batalha.js` reescritos
    por inteiro. `lib/pokemonDetalhe.js` recebeu o trecho de `montarTms` (TM/HM e tutor na mesma lista `tms`).
  - **Acertos animados:** `simularTurno` e `simularTroca` gravam `estado.passos` e `estado.animar`, e a
    `TelaBatalha` toca os passos com atraso de 800 ms, mostrando a barra de HP de cada acerto.
  - **Status:** sono, queimadura, veneno, paralisia, congelamento e confusão, com chance do efeito
    vinda da PokéAPI e números em `game_config`. Dream Eater exige alvo dormindo.
  - **Telas e loja:** aba "Move Tutors" em `AbasPokemon` (que também passou a listar TM/HM), loja
    `/loja/tutores` com `comprarTutor` (exige espécies na Pokédex e insígnias) e admin `/admin/tutores`
    com `salvarTutores`.
  - **Ajustes menores:** trechos em `run.js`, `runs.js`, `TelaBatalha`, `EditorPokemon`, `LojaTms`,
    `EditorTms`, `SubMenuLoja`, `SubMenuAdmin` e `/admin`.

  Fechou com 4 itens de teste e as notas novas ("Etapa 12"). A IA avisou que não rodou nada.
- **Problemas e correções pedidas:**
  - Nenhum erro de build ou de execução foi reportado neste chat. Se houve bugs ou ajustes depois dos
    testes, eles aconteceram fora deste chat e não foram registrados.
  - Pontos de atenção levantados na entrega:
    - O SQL remove todos os CHECKs de `tm_catalog` e `user_tms`, para aceitar os HMs.
    - `/pokemon/[id]` é SSG, então a aba nova só aparece depois de `next build`.
    - Foram deixados fora: HM05 (Flash), golpes de status sem `ailment`, flinch, NPCs com golpes de
      status, precisão e críticos.
  - Dream Eater mudou em relação ao commit 12, onde funcionava como dreno comum.

#### P8: Ajustes finais 2 (Pokédex por evolução, XP por inimigo, golpes herdados) | commit 14
- **Prompt específico (1ª mensagem):** o prompt-base do Projeto (com a lista de arquivos, incluindo
  `REGISTRO_PROMPTS_IA.md`, `HISTORICO_COMMITS.md` e `README.md`, e sem o pedido de "confirme em uma
  linha que você leu...") seguido de:
  > Nova etapa de ajustes finais depois que eu testei o jogo:
  > Implementar o sistema de se eu capturei a evolução final liberar na pokedex as anteriores, por exemplo capturar um dragonite libera o dratini e o dragonair na pokedex, para completar a pokedex mais facil, porque se você deixou escapar algum pokemon comum na sua forma inicial no inicio do jogo, não ficar preso ja que ele dificilmente vai aparecer no late game.
  >
  > - TMs e move tutors não estão resetando quando eu uso a opção de RESETAR pelo admin, continuam no inventario e na loja da como comprados
  > - Depois de algum tempo jogando tipo 40 minutos ou 1 hora o jogo ficou muito lento, fui tentar iniciar uma run e deu a mensagem: Erro ao criar a run: TypeError: fetch failed, ai tentei de novo e foi, depois de um tempo voltou ao normal, não sei se foi a internet ou a api, ou outra coisa.
  > - Aconteceu um bug onde eu tinha um gastly, ele evoluiu pra haunter, depois evoluiu pra gengar e o haunter não ficou liberado na pokedex, mas o gastly e o gengar sim, talvez implementando aquilo de o pokemon da ultima evolução liberar os antecessores da especie dele resolva [...]
  > - mudar o sistema de XP, do jeito que ta agora eu só ganho xp se derrotar o npc, quero deixar igual os jogos originais onde cada pokemon que você derrota ele ta o xp [...] a diferença de xp entre os niveis, por exemplo um pokemon de level 40 do meu time deve upar de nivel mais lento que um de level 20 no mesmo time [...] e me dizer quais variaveis eu mudo pra dar qual efeito de aceleração ou lentidão nessa parte de upar de nivel.
- **Resumo da resposta:** a IA entregou, sem biblioteca nova e com 1 SQL novo:
  - `sql/ajustes_finais.sql` (chave `xp_level_gap_exponent` e novo rótulo de `xp_per_enemy_level`);
  - `lib/pokedex.js` (`especiesComAnteriores` e `registrarNaPokedex`) aplicado em `tentarCaptura`,
    `aplicarRecompensas`, `escolherEvolucao` e `liberarPokemon`, mais a action `sincronizarPokedex` e o bloco
    "Completar a Pokédex pelas evoluções" em `FerramentasTeste`;
  - `resetarProgresso` passando a apagar `user_tms` e `user_tutors`;
  - `lib/supabase/fetch.js` (`fetchComTentativas`) e `lib/supabase/server.js` reescrito para usá-lo;
  - o novo XP por inimigo (`xpPorInimigo` em `lib/jogoRegras.js`, `calcularRecompensas` reescrita, o helper
    `concluirTurno` e `executarTurno`, `trocarPokemon` e `desistirRun` reescritas em `app/actions/run.js`,
    `runs.state.xpLuta` e o card "Experiência da luta" em `TelaBatalha`).

  Entregou também uma tabela de variáveis do `/admin/config` (`xp_per_enemy_level`,
  `xp_level_gap_exponent`, `xp_curve_base`, `xp_curve_exponent`, `boss_xp_multiplier` e o `value` dos doces),
  4 itens de teste e as notas novas ("Ajustes finais 2").
- **Problemas e correções pedidas:**
  - **Haunter não liberado:** a IA não achou a causa pelo código; a solução foi o `registrarNaPokedex`
    mais a ferramenta de completar a Pokédex (causa não confirmada).
  - **`fetch failed` e lentidão:** a IA disse que o erro veio do Supabase e não conseguiu confirmar a causa.
    Entregou as tentativas automáticas e sugeriu testar com `npm run build && npm start`.

  **Pedido 2: golpes herdados das pré-evoluções**
  > para os ginasios funcionarem eu preciso que os pokemon evoluidos aprendam os golpes das suas pre evoluções se eles ja tiverem nivel para aprender, por exemplo o arcanine e a ninetales são muito fracos porque eles quase não tem golpes, precisaria da pre evolução dele ter atingido niveis superiores sem evoluir para ai sim aprender os golpes, mas como isso não tem como acontecer aqui temos que implementar isso da evolução ficar com os golpes da pre evolução liberados para aprender, faça isso e coloque junto da nota ## Ajustes finais 2 e mande ela atualizada

  **Resposta:** `herdarGolpes` em `lib/pokemonDetalhe.js`, que acrescenta a `dados.golpes` os golpes das
  pré-evoluções (marcados com `herdadoDe`), e a mostra "herdado de X" em `AbasPokemon`. Nenhuma action
  precisou mudar, porque tudo lê `dados.golpes`. A IA deixou duas observações: Pokémon com golpes já
  escolhidos mantêm a escolha, e `/pokemon/[id]` precisa de novo build.

  **Pedido 3: golpes repetidos**
  > temos um problema agora, por exemplo no gengar ele aprende dream eater no lv 28 herdado e no lv 31 dele mesmo, que ele ja ia aprender, ele tambem aprende shadow ball no lv 36 pelo gastly e no lv 45 por ele mesmo, entre outros golpes e outros pokemon que fazem isso. Garanta que se o pokemon ja aprende esse golpe naturalmente, ele não entre de novo pelo metodo de herdar, se for complicado tirar isso da aba de golpes por nivel, pelo menos garanta que durante a run não apareça uma segunda vez para colocar o dream eater por exemplo, ja que é o mesmo golpe. edite a nota e mande ela atualizada de novo

  **Resposta:** a IA corrigiu a origem: o golpe herdado só entra se o Pokémon **nunca** o aprende por conta
  própria, em nenhum nível (troca em um trecho de `herdarGolpes`). Com isso a aba e a run deixam de repetir
  o golpe. Mandou a nota atualizada, com a regra nova.
- **Observação:** a primeira regra da IA só barrava o herdado "no mesmo nível ou antes", o que não
  evitava o caso que eu relatei (herdado em nível menor que o próprio). Foi preciso eu perceber jogando
  e pedir a correção.

### Documentação final (README + histórico + este registro)
- **Prompt:** pedido para montar o README com o que o professor exige (requisitos e receitas) e
  descrever instalação, configuração e como jogar; criar este arquivo de registro de prompts
  (estruturado, para ser preenchido pelos chats anteriores); e reconstruir o histórico dos 15 commits
  (sem mensagens descritivas) em `docs/HISTORICO_COMMITS.md`, informando a lista de títulos dos commits.
- **Resultado:** `README.md`, `docs/HISTORICO_COMMITS.md` e este arquivo. A IA informou que
  reconstruiu os commits 8 a 14 a partir das [notas_do_projeto.md](notas_do_projeto.md) e os commits
  0 a 6 a partir do código atual, e que estes últimos precisavam de confirmação. Depois, os chats
  da época (chat 2 e P1 a P6 e P8) confirmaram e completaram cada commit. O P7 revisou os três
  documentos, corrigiu links e documentou a ordem de execução dos scripts de `sql/`.

### Scripts SQL gerados pela IA

Todo o SQL do projeto foi gerado pela IA e está salvo em `sql/`:
- `chat1.sql` (Chat 1), `p1.sql`, `p2.sql` e `p3.sql` foram executados primeiro direto no editor do
  Supabase e salvos depois, a meu pedido.
- `ranking.sql` (P4), `tms.sql` e `tms_extras.sql` (P5), `status_hm_tutores.sql` (P6) e 
  `ajustes_finais.sql` (P8) foram salvos quando os chats os geraram.

A ordem de execução está no README. O estado final do banco está em [banco_schema.md](banco_schema.md).

---

## Reflexão sobre o uso da IA

### O que funcionou bem
- **Planejar antes de codar.** Usar o Chat 1 só para escolher tema, banco e arquitetura e gerar um
  documento de requisitos ([Projeto_com_roteiro_em_etapas.txt](Projeto_com_roteiro_em_etapas.txt))
  evitou começar a codificar sem rumo. A IA também pesquisou as APIs do Spotify e do YouTube e
  desaconselhou minha ideia inicial (limites de cota, OAuth duplo e nenhum conteúdo estático para
  o SSG), o que me poupou de abandonar um projeto no meio.
- **Etapas pequenas com "ok".** Receber poucos arquivos por vez, com itens de teste, me deixou
  validar cada etapa no VS Code antes de seguir. Os commits ficaram grandes, mas cada um
  correspondia a algo que eu já tinha testado.
- **Memória do projeto entre chats.** Quando o chat 2 ficou longo e consumiu a cota de tokens,
  migrei para a aba Projetos com `codigo_atual.txt`, `banco_schema.md` e `notas_do_projeto.md`.
  As notas novas ao fim de cada etapa e o pedido de "confirme que leu tal arquivo" mantiveram o
  contexto sem repetir o histórico.
- **Decisões de arquitetura da IA que se mostraram boas:**
  - Navbar como Client Component, para manter `/pokemon/[id]` estático.
  - Todos os números do jogo em `game_config` e `items`, ajustáveis pelo admin.
  - Estado da run com versão (*compare-and-swap*), contra turno ou XP em dobro.
  - Devolução da bola ou do dinheiro quando uma gravação falha no meio.
- **Transparência.** A IA listou as interpretações que assumiu (as 11 do Chat 1, "já capturado",
  "mais fortes por último"), avisou da limitação de segurança do projeto (RLS sem `service_role`)
  e diagnosticou bem causas como o `redirect()` dentro de `try/catch` e a coluna `int` com
  sinergia decimal.

### Onde a IA errou e como percebi/corrigi
- **Tailwind (Chat 2):** a IA presumiu `@tailwindcss/postcss`, mas meu projeto tinha
  `@tailwindcss/turbopack`. Percebi pela navbar sem estilo e pelo ☰ que não abria. Resolvi
  trocando o pacote e criando `postcss.config.mjs`.
- **Mal-entendido do NPC (P1):** a IA entendeu que o Charmander do jogador não usava o golpe certo,
  mas era o Squirtle NPC que sorteava o golpe. Corrigi na hora, e daí surgiu o golpe de maior
  dano esperado.
- **Instrução ambígua de import (P1):** o erro "the name `golpesEquipados` is defined multiple times"
  veio de uma instrução confusa. A IA assumiu o erro e mandou deixar só o import de `@/lib/golpes`.
- **Aviso falso em `admin.js` (P3):** a IA disse que `darDinheiro` estava com o final trocado.
  Comparei com o `codigo_atual.txt`, estava correto, e ignorei o aviso.
- **Golpes por nível sumiram (P5):** depois de várias edições do tipo "troque X por Y" em arquivos
  longos, a aba ficou vazia em todos os Pokémon. A IA não achou uma causa única. Resolvi pedindo os
  arquivos reescritos por inteiro, com `montarTms` isolado em `try/catch`. A lição foi pedir
  arquivos completos nos pontos sensíveis.
- **Bugs que só apareceram jogando:** o falso "Falha de conexão", o botão da Home sem efeito, a luta
  travada sem golpe que cause dano (impasse), a ausência de troca de Pokémon e os raros demais
  depois de 10 espécies. A IA não os previu, e só os encontrei testando.
- **Erro silencioso do banco (P3):** a coluna `teams.synergy_points` como `int` recusava 0,5 sem
  mostrar erro na tela, e a barra ficou presa em 0. Foi preciso eu notar o sintoma para a IA
  achar a causa.
- **Hipótese não confirmada (P2):** a sinergia do admin "não aumentava". A IA propôs uma causa
  provável (filtro do `update`), avisou que não podia confirmar e a correção resolveu.
- **Escopo menor que o pedido (P5):** na primeira entrega dos efeitos de golpe, só vieram prioridade,
  vários acertos e autodestruição. Recuo, dreno, 2 turnos e recarga ficaram para uma segunda rodada
  que eu pedi.
- **Entrega sem rodar (P6):** a IA avisou que não executou o código do commit 13, então os testes
  foram só meus.
- **Golpes herdados repetidos (P8):** a primeira regra de herança só impedia o golpe repetido se o
  Pokémon o aprendesse no mesmo nível ou antes. O Gengar ficou com Dream Eater no nível 28 (herdado) e no 31
  (próprio). Percebi jogando e a IA trocou a regra para "nunca herdar o que o Pokémon já aprende".
- **Causas não confirmadas (P8):** a IA não achou a causa do Haunter não liberado nem do `fetch failed`.
  Em ambos entregou uma mitigação (`registrarNaPokedex` e as tentativas de rede), avisando que não podia
  confirmar. A entrega também não foi executada pela IA.
- **Documentação:** o histórico dos commits 0 a 6 foi inicialmente deduzido do código, não lembrado.
  Precisei confirmar com os chats da época.
- **Meus próprios erros que a IA ajudou a pegar:**
  - Instalei o projeto com TypeScript (a IA apontou e refiz).
  - Escrevi "etapa 8" nos pedidos da 9 (ela entendeu pelo contexto).
  - O `.env.local` estava com a URL errada.
- **SQL só no editor do Supabase:** o schema base e os ajustes dos chats 1, P1, P2 e P3 ficaram
  só no editor, sem arquivo. Percebi ao montar o README, que precisava mandar o professor rodar o
  banco. Recuperei os scripts dos chats e os salvei em `sql/`. A lição foi salvar cada SQL na pasta
  na hora em que ele é gerado.

### O que eu mesmo decidi/projetei (regras do jogo, escopo, testes)
- **Tema:** recusei filmes e a Pokédex simples (já feita em Dart), propus o conversor
  Spotify→YouTube e, depois da análise da IA, escolhi Pokémon com jogo roguelike.
- **Regras do jogo (descritas por mim no Chat 1):**
  - Só os 151 da 1ª geração.
  - Inicial escolhido e demais bloqueados.
  - Runs contra NPCs, com chefe 5 níveis acima.
  - Loja de bolas e doces, captura dos derrotados e raridades por quantidade de capturas.
  - Sinergia, 8 ginásios, Elite 4 com bônus para lendário, lendários só no fim.
  - Modo admin com **todos os números ajustáveis**.
- **Mudanças de regra no meio do caminho:**
  - Golpes do Fire Red em vez do Red/Blue.
  - Sinergia por time, com perda de pontos por troca em vez de zerar.
  - Tier "muito comum" e dois requisitos por tier.
  - Ginásios em sequência.
  - Time do NPC ordenado do mais fraco ao mais forte.
  - Struggle com poder 10.
  - Fluxo da tela de run depois do inicial.
- **Funcionalidades extras:** TMs, HMs, Move Tutors, efeitos de golpe, status em batalha e
  animação de vários acertos.
- **Testes:** testei cada etapa jogando e reportei os bugs.
- **Processo:** montei o plano de migração para a aba Projetos (arquivos de contexto, comandos para
  gerar o `codigo_atual.txt` e o schema do banco, ciclo de atualização a cada etapa).
- **Organização:** defini os 14 commits, os títulos e a documentação.

### Minha avaliação pessoal
- **O que mais me surpreendeu ou ajudou:**  
O que mais me ajudou foi que eu não entendia bem os conceitos da disciplina nem de JavaScript e de configuração de projeto. Sem a IA, eu não conseguiria ter criado nada do que construí. O que mais me surpreendeu foi que ela cometeu poucos erros.
As etapas 1 a 6 funcionaram de primeira, uma após a outra. Em alguns momentos uma parte dependia de outra que só seria implementada mais adiante, mas mesmo assim tudo funcionou sem erros. O destaque é a parte de login, que funcionou sem nenhum erro.

- **O que eu faria diferente num próximo projeto com IA:**  
Eu comecei usando um chat para colocar minhas ideias e montar um prompt, e depois levei esse prompt para um segundo chat, onde o projeto foi feito. Esse segundo chat foi ficando grande demais e consumiu todos os meus tokens. Eu não conhecia a aba Projetos, que ajudou porque permite trabalhar em pequenas etapas: eu atualizo os arquivos e, ao abrir um novo chat, a IA já consegue lê-los.
Num próximo projeto, eu manteria o primeiro chat para organizar as ideias e montar o prompt, mas em vez de ir para um segundo chat, criaria logo o projeto e faria tudo nele desde o início.
Outra mudança: em vez de ir aprendendo durante o processo, eu pediria à IA, antes de começar, que me explicasse os conceitos e a divisão das pastas, como o que vai em app, em components e em lib. Assim eu ficaria menos perdido durante o desenvolvimento. Por exemplo, perguntei se golpes físicos e especiais já usavam os stats corretos (um Pokémon com pouco ataque especial causa menos dano com golpes especiais), e isso já estava implementado. Gastei tokens com uma dúvida que um entendimento prévio teria evitado.

- **O quanto do código eu entendo e revisei por conta própria:**  
Se olho cada parte separadamente, entendo algumas coisas, mas como o código é grande e complexo, entendo pouco do todo. Não revisei o código linha por linha, porque tudo estava funcionando e, nas poucas vezes em que apareceu algum erro, a IA enviou a correção, que funcionou e o erro não voltou.
No lugar de revisar o código, eu validei o resultado de cada etapa: testei no navegador todos os itens da lista de testes fornecida e conferi no Supabase as tabelas, colunas e linhas sendo criadas.

- **O que aprendi sobre Next.js, Supabase e as receitas 13 a 21 com esse processo:**  
Aprendi como o Next.js organiza uma aplicação. A pasta app define as rotas e o que é mostrado em cada uma, e também guarda as Server Actions, funções que rodam apenas no servidor e não no navegador. Na pasta components ficam as peças visuais reutilizáveis, e as que têm interação com o usuário usam o "use client", que faz o código rodar no navegador. Na pasta lib fica a lógica do jogo, como os cálculos da batalha, além da conexão com o Supabase.
Aprendi também que o Supabase guarda o estado do jogo: os Pokémon de cada jogador e seus níveis, a Pokédex, o dinheiro e os dados das runs. Cada conta só acessa os seus próprios dados, por causa das regras de segurança do banco (RLS). As páginas e as Server Actions buscam e gravam esses dados para montar as telas.
O Supabase também guarda os dados de configuração do jogo, como probabilidades e a classificação de raridade dos Pokémon. O administrador altera esses valores pela tela de admin do site, e as mudanças são gravadas no banco, sem precisar mexer no código. Apenas o status de administrador de uma conta é definido direto no banco.
As receitas 13 a 21 estão abordadas ao longo de todo o projeto, e pretendo detalhar cada uma delas depois. Ainda estou aprofundando meu entendimento, mas já consigo explicar a divisão de responsabilidades entre servidor, navegador e banco de dados.

- **Limites que percebi no uso da IA (cota de tokens, chats longos, erros de contexto):**  
Usei um segundo chat que fez da etapa 0 até a etapa 7. As etapas 0 a 5 foram feitas em um dia sem acabar meu limite, o que me surpreendeu. Quando voltei em outro dia para a etapa 6, meu limite de tokens acabou em uma única resposta, provavelmente por ser muito longa. Na etapa 7 aconteceu algo parecido: o limite acabou em uma ou duas respostas. Não percebi a IA esquecendo informações durante o processo.
Para resolver, passei a usar a aba Projetos do Claude, onde os arquivos ficam guardados e não preciso reenviá-los a cada chat. Senti uma economia de cerca de 20% de tokens em comparação ao chat normal, além de mais organização. Mas esperava uma redução bem maior, a ponto de fazer os ajustes da etapa 7 em diante em um dia, e isso não aconteceu. Acredito que, como os arquivos eram grandes, a IA gastava tokens para lê-los.
Acredito que, para gastar menos tokens, o caminho seria entender melhor o assunto e fazer perguntas focadas, para que a IA vá direto ao ponto em vez de gerar ou reler tudo.

- **Como validei que o código funciona (testes manuais, build, deploy):**  
A cada etapa, eu recebia uma lista de 4 a 5 testes e testava cada funcionalidade no navegador. Também testava por conta própria coisas que não estavam na lista, mas que eu entendia que deveriam funcionar. Dessa forma encontrei bugs que não estavam documentados em lugar nenhum. Por exemplo, na busca de Pokémon, a seta de voltar levava para a aba da Pokédex em vez de voltar para a aba de busca.
Rodei também o next build, pedido para demonstrar a geração estática (SSG). Ele compilou sem erros de lógica. Os problemas que apareceram foram de configuração, como um nome errado ou uma letra faltando em um arquivo, e um erro de CSS no início do projeto. Esses problemas estão documentados nos arquivos do projeto.
O projeto foi publicado na Vercel na versão final do jogo. Optei por publicar apenas depois de fazer os testes finais e confirmar que tudo funcionava como eu queria, e o link da publicação fica no README.