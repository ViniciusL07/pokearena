# Histórico de commits e evolução do projeto

Os commits do projeto foram grandes (uma etapa inteira cada) e sem descrição. Este documento
registra, commit a commit, o que mudou. Os commits automáticos do `create-next-app` e o do **projeto inicial** que contem
`package.json`/`package-lock.json` ficam de fora. Os ajustes feitos depois de cada etapa foram
enviados junto com o commit dela.

> **Como ler:** a *fonte* indica de onde veio a informação.
> - **chat 1** = planejamento (fora do Projeto Claude), gerou o roteiro em etapas e o SQL base.
> - **chat 2** = implementou as etapas 0 a 6 e a primeira parte da etapa 7.
> - **P1 a P7** = chats dentro da aba Projetos do Claude:
>   - **P1**: ajustes da etapa 7 e a etapa 8 (com seus ajustes).
>   - **P2**: etapa 9 e seus ajustes.
>   - **P3**: etapa 10 e seus ajustes.
>   - **P4**: etapa 11.
>   - **P5**: ajustes finais, TMs e efeitos de golpes.
>   - **P6**: acertos animados, HM, Move Tutors e status.
>   - **P7**: documentação final (README, este histórico e o registro de prompts) e seus ajustes.
>   - **P8**: ajustes finais 2 (Pokédex por evolução, reset de TMs/tutores, rede, XP por inimigo e golpes herdados).

## Visão geral

| # | Commit | Etapa | Receitas | Fonte |
|---|---|---|---|---|
| 0 | chore: configura fundação com Supabase, proxy, config e layout raiz | 0 | 13/14/15 | chat 2 |
| 1 | feat: adiciona autenticação com login, cadastro e logout | 1 | 20 | chat 2 |
| 2 | feat: adiciona Pokédex com busca e filtro por nome e tipo | 2 | 16/17 | chat 2 |
| 3 | feat: adiciona página de detalhe do Pokémon com SSG e loading | 3 | 21 | chat 2 |
| 4 | feat: adiciona buscador client-side e API route da PokéAPI | 4 | 18/19 | chat 2 |
| 5 | feat: adiciona escolha do inicial, meus Pokémon e CRUD de times | 5 | 20 | chat 2 |
| 6 | feat: adiciona painel admin para configurações e ferramentas de teste | 6 | 20 | chat 2 |
| 7 | feat: adiciona sistema de runs, batalha, XP, evolução e dinheiro | 7 | 18/20 | chat 2 + P1 |
| 8 | feat: adiciona captura de Pokémon, loja de itens e troca durante batalhas | 8 | 18/20 | P1 |
| 9 | feat: adiciona sinergia, ginásios e insígnias | 9 | 18/20 | P2 |
| 10 | feat: adiciona Elite 4, evento lendário e tela de jogo zerado | 10 | 20 | P3 |
| 11 | feat: adiciona ranking, histórico e acabamento final | 11 | 16 | P4 |
| 12 | feat: adiciona TMs e efeitos aos golpes de dano | extra | 20 | P5 |
| 13 | feat: adiciona MoveTutors, acertos animados e golpes de status | 12 (notas) | 18/20 | P6 |
| 14 | feat: adiciona Pokédex por evolução, XP por inimigo derrotado e golpes herdados das pré-evoluções | extra | 20/21 | P8 |

Marco: ao fim do commit 8 os requisitos mínimos da disciplina já estavam cumpridos
(Supabase, API própria, Server Actions, CRUD, autenticação e página restrita).

---

## Commit 0: Fundação
**Mensagem:** `chore: configura fundação com Supabase, proxy, config e layout raiz`
**Fonte:** Chat 2 (implementação).  
**Hash:** [1b9a7c1b0300f8d0cb81c89619e148447d1ab266](https://github.com/ViniciusL07/pokearena/commit/1b9a7c1b0300f8d0cb81c89619e148447d1ab266)

**O que mudou**
- **Clientes Supabase** em `lib/supabase/`: `client.js` (`createBrowserClient`), `server.js` (`createServerClient` com `cookies()` de `next/headers`, assíncrono) e `proxy.js` (`updateSession`, que renova o token com `getClaims()` e não bloqueia rotas).
- **`proxy.js` na raiz** (Next 16 usa `export function proxy`, não `middleware.js`). O `matcher` exclui estáticos, imagens e `/pokemon/*`, para o SSG ficar puro e sem cookies.
- **`lib/auth.js`:** `getUsuario` (usa `getClaims()`, nunca `getSession()`), `exigirUsuario` (redireciona para `/login`) e `exigirAdmin` (exige `profiles.is_admin`, senão vai para `/`).
- **`lib/config.js`:** `getConfig`, `getNumero` (falha com mensagem clara se a chave não existir), `getItens`, `getItensPorChave` e `limparCacheConfig`. Cache de 10 s que **não guarda resultado vazio** (consulta sem login bloqueada pela RLS).
- **`next.config.mjs`** com `images.remotePatterns` para `raw.githubusercontent.com/PokeAPI/sprites/**`.
- **`components/Navbar.js`** (Client Component): lê a sessão e o perfil (username, dinheiro, `is_admin`) no navegador, recarrega a cada troca de rota e em `onAuthStateChange`, tem menu responsivo (☰) e links montados com `.map()` e `key`. O link Admin só aparece para admins (o bloqueio real é no servidor).
- **`app/layout.js`** (layout raiz com `metadata`, Navbar, `<main>` e rodapé), `app/globals.css` (Tailwind v4) e uma home provisória.

**Decisões**
- Nenhum número do jogo no código (tudo vem de `game_config` e `items`); segurança por RLS, sem `service_role`.
- A Navbar lê a sessão **no navegador**: se o layout raiz lesse cookies no servidor, todas as rotas virariam dinâmicas e o SSG de `/pokemon/[id]` se perderia.

**Problemas encontrados**
- `.env.local` com só o ID do projeto: a URL precisa ser `https://<id>.supabase.co` (erro "Invalid supabaseUrl").
- Tailwind sem efeito (menu sem estilo, ☰ sem abrir): o projeto vinha com `@tailwindcss/turbopack`. Foi trocado por `@tailwindcss/postcss`, com o `postcss.config.mjs` criado à mão.

---

## Commit 1: Autenticação
**Mensagem:** `feat: adiciona autenticação com login, cadastro e logout`
**Fonte:** Chat 2 (implementação).  
**Hash:** [3209f4afa6b9a0e9c2fc8f887341f42b13ba4b0f](https://github.com/ViniciusL07/pokearena/commit/3209f4afa6b9a0e9c2fc8f887341f42b13ba4b0f)

**O que mudou**
- **`app/actions/auth.js`** (Server Actions):
  - `cadastrar` valida no servidor o username (3 a 20 caracteres: letras, números ou `_`), o e-mail, a senha (mínimo 6) e a confirmação. O username vai em `options.data` do `signUp`, e o trigger do banco o copia para `profiles`. Se o cadastro não gerar sessão, avisa para conferir se "Confirm email" está desativado.
  - `entrar` usa `signInWithPassword`, e `sair` faz o `signOut`.
  - Os erros do Supabase são traduzidos para português (credenciais, e-mail já cadastrado, username em uso, limite de tentativas).
- **`components/FormularioAuth.js`** (Client Component) para login e cadastro (prop `modo`), com inputs controlados (`useState`), `isLoading` que desabilita o botão e exibição de erro. A action devolve `{ erro }` ou faz `redirect('/')`.
- **`/login` e `/cadastro`**: Server Components que redirecionam para a home quem já está logado.
- **`components/Navbar.js`:** o logout passou a chamar a Server Action `sair`. O restante da Navbar condicional (Entrar/Cadastrar ou usuário, dinheiro e Sair) já vinha do commit 0.

---

## Commit 2: Pokédex
**Mensagem:** `feat: adiciona Pokédex com busca e filtro por nome e tipo`
**Fonte:** Chat 2 (implementação).  
**Hash:** [59b6e0718f94149fc36a5b621cad3f843bc0d2a4](https://github.com/ViniciusL07/pokearena/commit/59b6e0718f94149fc36a5b621cad3f843bc0d2a4)

**O que mudou**
- **`lib/tipos.js`:** os 18 tipos (valor da PokéAPI e rótulo em português) e `rotuloTipo`.
- **`lib/pokemon.js`:** `listarPokemon` e `idsDoTipo` (fetch à PokéAPI com cache de 24 h), `nomeBonito`, `urlSprite` e `TOTAL_POKEMON`.
- **`components/CartaoPokemon.js`:** componente com props. Bloqueado vira silhueta (`brightness-0`) com "???" e **sem link**; liberado leva a `/pokemon/[id]`.
- **`app/pokedex/layout.js`:** `<Form>` de `next/form` (campos `nome` e `tipo`) que **permanece montado** enquanto só o `{children}` muda (receita 17).
- **`app/pokedex/page.js`:** `async`, com `await searchParams`, validação do tipo contra a lista, filtro por nome ou número, tratamento de erro da PokéAPI e mensagem de "nenhum encontrado". Se houver sessão, busca `pokedex_entries`, mostra o contador `X/151 obtidos` e bloqueia o que não foi obtido. Como depende do usuário, é dinâmica (não estática).

**Problemas:** nenhum reportado.

---

## Commit 3: Detalhe do Pokémon (SSG)
**Mensagem:** `feat: adiciona página de detalhe do Pokémon com SSG e loading`
**Fonte:** Chat 2 (implementação).  
**Hash:** [ed42425ea484626096249c3702d16f97cb056d54](https://github.com/ViniciusL07/pokearena/commit/ed42425ea484626096249c3702d16f97cb056d54)

**O que mudou**
- **`lib/pokemonDetalhe.js`** (`obterPokemonCompleto`, com `cache` do React compartilhado entre `generateMetadata` e a página): descrição, habilidades, golpes por nível (inicialmente Red/Blue, só level-up e com poder, ordenados), stats com total e árvore de evolução.
  - Preferência de idioma: pt-BR, pt e en.
  - 3 tentativas por requisição, porque o build faz muitas chamadas.
  - Evoluções fora dos 151 (Pichu, Espeon etc.) são removidas.
  - `descreverEvolucao` monta o requisito (nível, pedra, troca).
- **`components/EtiquetaTipo.js`:** etiqueta colorida (classes escritas por extenso para o Tailwind encontrá-las).
- **`components/AbasPokemon.js`** (Client Component): 5 abas (descrição, habilidades, golpes por nível, stats com barras e evolução em árvore recursiva).
- **`app/pokemon/[id]/page.js`:** `generateStaticParams` com 151 ids, `dynamicParams = false` (ids inválidos dão 404), validação do id, `generateMetadata`, `next/image` com a arte oficial e botões Anterior/Próximo.
- **`app/pokemon/[id]/loading.js`:** esqueleto de carregamento.
- Página **pública e sem cookies**, mantida estática.

**Problemas:** nenhum reportado nesta etapa. A fonte dos golpes foi trocada depois (ver commit 5).

---

## Commit 4: Buscador e API própria
**Mensagem:** `feat: adiciona buscador client-side e API route da PokéAPI`
**Fonte:** Chat 2 (implementação).  
**Hash:** [f78c4626d4f0bd7c66ffd1fbb160a2d82d8149bb](https://github.com/ViniciusL07/pokearena/commit/f78c4626d4f0bd7c66ffd1fbb160a2d82d8149bb)

**O que mudou**
- **`lib/pokemonLista.js`:** lista normalizada `[{ id, nome, tipos }]` dos 151. Os tipos vêm de 18 consultas `/type/{tipo}` (em vez de 151 consultas individuais), com cache de 24 h.
- **`app/api/pokemon/route.js`:** `GET` com filtros `nome` e `tipo` lidos de `request.nextUrl.searchParams`, validação do tipo (400), resposta com `Response.json` e erro 502 se a PokéAPI falhar. Não há `page.js` nessa pasta.
- **`components/BuscadorPokemon.js`** (Client Component): formulário isolado em `React.memo` com inputs controlados, busca em `useCallback`, `isLoading` ("Buscando..."), botão Limpar, carga inicial dos 151 em `useEffect` e `AbortController` para cancelar buscas antigas.
- **`/buscar`:** página que hospeda o componente; link "Buscador" na Navbar.

**Decisão:** o buscador ficou em rota própria para não duplicar o formulário da Pokédex, que usa o `Form` do servidor (receita 17).

**Problemas:** nenhum reportado.

---

## Commit 5: Inicial, Meus Pokémon e Times
**Mensagem:** `feat: adiciona escolha do inicial, meus Pokémon e CRUD de times`
**Fonte:** Chat 2 (implementação).  
**Hash:** [0c5a0c029768a1e31145d8b500bde8c6e9fbb023](https://github.com/ViniciusL07/pokearena/commit/0c5a0c029768a1e31145d8b500bde8c6e9fbb023)

**O que mudou**
- **Guarda das páginas do jogo:** `lib/jogo.js` (`exigirInicial`: exige login e ao menos 1 Pokémon, senão vai para `/iniciar`).
- **Regras reutilizáveis:** `lib/jogoRegras.js` (XP para o próximo nível, lido de `game_config`), `lib/golpes.js` (golpes de dano até o nível atual e conjunto padrão de 4) e `lib/evolucao.js` (próximas evoluções; pedra, troca e demais usam `evolution_fallback_level`).
- **`/iniciar`:** `EscolherInicial` e `escolherInicial`. A action valida o inicial (1, 4 ou 7), lê `starter_level`, cria `owned_pokemon` (habilidade e golpes padrão), `pokedex_entries`, o time "Meu Time" e o membro, **desfazendo** o que criou se algum passo falhar.
- **`/meus-pokemon`:** lista com nível e `BarraXp`. **`/meus-pokemon/[id]`:** nível, XP, "evolui para ... no nível X", `EditorPokemon` (habilidade e até 4 golpes) e as abas. `salvarPersonalizacao` valida no servidor o dono, a habilidade, o limite de 4, golpes sem repetição e se são de dano já aprendidos.
- **CRUD de times** (`app/actions/times.js`): `criarTime`, `renomearTime`, `excluirTime` (se faltar `ON DELETE CASCADE`, apaga os membros e tenta de novo) e `definirMembros` (formação inteira, até 6, valida dono e repetidos, restaura a formação anterior se a gravação falhar). Telas: `/times` (cartões com sprites e select aninhado `team_members(owned_pokemon(...))`), `/times/[id]` com `EditorTime` (renomear, adicionar, remover e reordenar), `FormularioNovoTime` e `BotaoExcluirTime`.
- **Layouts aninhados** de `/meus-pokemon` e `/times` com `SubMenuEquipe`.

**Decisões de modelagem:** `owned_pokemon.xp` guarda o XP **dentro do nível atual** (zera ao subir); `moves` guarda o *slug* do golpe da PokéAPI; `ability` guarda o nome da habilidade.

**Ajustes incluídos**
- **Troca da fonte dos golpes de Red/Blue para o Fire Red** (`firered-leafgreen`, com reserva em `emerald` e `ruby-sapphire`, escolhido uma vez por Pokémon para não misturar jogos). Alterou `montarGolpes` em `lib/pokemonDetalhe.js` e o texto da aba de golpes. É preciso apagar a pasta `.next` (cache) e regravar os golpes do inicial já criado.
- **Esclarecimento:** `owned_pokemon` e `pokedex_entries` são independentes, sincronizadas apenas pelo código das Server Actions.

**Problemas:** nenhum erro reportado.

---

## Commit 6: Painel admin
**Mensagem:** `feat: adiciona painel admin para configurações e ferramentas de teste`
**Fonte:** Chat 2 (implementação).  
**Hash:** [4f3c8dbe4f2aaceac7baa063eb478392f80dc028](https://github.com/ViniciusL07/pokearena/commit/4f3c8dbe4f2aaceac7baa063eb478392f80dc028)

**O que mudou**
- **Estrutura:** `app/admin/layout.js` (`exigirAdmin` + `SubMenuAdmin`), painel inicial com atalhos e sub-rotas `/admin/config`, `/itens`, `/catalogo`, `/ginasios` e `/testes`. Cada página repete `exigirAdmin()`, e cada action começa com `admin()`, que confere sessão e `is_admin` de novo. A RLS é a terceira barreira.
- **`app/actions/admin.js`:** as escritas usam `.select()` para detectar quando a RLS barrou (0 linhas afetadas), e `limparCacheConfig()` após salvar.
  - `salvarConfig` e `salvarItem` (validam números).
  - `salvarCatalogo` e `classificarAutomaticamente`.
  - `salvarGinasio`, com `validarTreinadores`: JSON, 1 a 10 treinadores, 1 a 6 Pokémon com ids de 1 a 151 e exatamente 1 líder, que precisa ser o último.
- **Telas:**
  - `FormularioConfig` (campos agrupados por `group_name`).
  - `TabelaItens` (salva por linha).
  - `EditorCatalogo` (151 linhas, destaque das alteradas e filtro).
  - `EditorGinasios` (JSON validado).
- **`lib/classificacao.js`:** raridade e dificuldade por soma de stats base + bônus por estágio de evolução (só espécies 1-151). Os limites ficam como constantes no topo do arquivo (não são números do jogo). Os lendários já marcados no catálogo são **mantidos**, sem lista fixa. Requisições em lotes de 20.
- **Ferramentas de teste:** dar dinheiro, definir sinergia, definir nível (o XP volta a 0, sem disparar evolução), liberar todos ou um Pokémon (no `starter_level`, gravando também na Pokédex), dar insígnias e **resetar o progresso** (exige digitar `RESETAR` e volta a `/iniciar`).

**Problemas:** nenhum reportado.

---

## Commit 7: Runs, batalha, XP, evolução e dinheiro
**Mensagem:** `feat: adiciona sistema de runs, batalha, XP, evolução e dinheiro`
**Fonte:** Chat 2 (implementação inicial) e P1 (ajustes).  
**Hash:** [b8f03c185025fd063c25e22546ac6547ee670acb](https://github.com/ViniciusL07/pokearena/commit/b8f03c185025fd063c25e22546ac6547ee670acb)

**O que mudou**
- **`lib/tabelaTipos.js`:** tabela de eficácia dos tipos (moderna, com Fairy e Steel) e `eficacia()` para defensores de 1 ou 2 tipos.
- **`lib/batalha.js`:** `calcularStats` (HP e demais stats pela fórmula do projeto), `calcularDano` (STAB, tipo e fator aleatório de 0,85 a 1; Atk/Def para golpes físicos e Sp.Atk/Sp.Def para especiais, pela `damage_class`) e `simularTurno` (ordem por Speed, empate para o jogador; ao desmaiar entra o próximo; vitória ou derrota). Há uma trava de 300 turnos contra lutas infinitas.
- **`lib/runs.js`:** monta o time do jogador (HP cheio e stats do nível atual) e o dos NPCs a partir de `pokemon_catalog` (raridades liberadas pelo número de espécies na Pokédex). Nível do NPC = maior nível do time + `npc_level_offset` (chefe + `boss_level_bonus`); tamanho do time = o do jogador + `npc_team_size_offset`. Também tem `golpeEsforco` (Struggle lido da PokéAPI), `aplicarXp`, `calcularRecompensas` e `aplicarRecompensas`.
- **`app/actions/run.js`** (Server Actions): `iniciarRun`, `executarTurno`, `proximoNpc`, `escolherEvolucao`, `desistirRun` e `finalizarRun`.
- **Telas:** `app/run/page.js` (nova run ou retomada da run ativa), `IniciarRun` (escolha do time e do doce) e `TelaBatalha` (Client Component com `useState`, `isLoading`, `useCallback` e `memo`; barras de HP, log do turno, recompensas e evoluções pendentes).
- **Regras de run:** uma run `active` ou `capture` por usuário; o estado fica em `runs.state` com número de versão (*compare-and-swap*), então um clique duplo não aplica turno nem XP em dobro. O XP e o dinheiro são gravados a cada NPC vencido, e perder mantém o que já foi ganho. O time é curado entre os NPCs. A evolução é automática (com escolha quando há mais de uma opção) e registra a nova espécie na Pokédex. O doce é consumido ao iniciar a run. Cada luta grava uma linha em `battles`.

**Ajustes incluídos (P1)**
- **Golpes novos durante a run:** ao subir de nível, `aplicarXp` lista os golpes de dano aprendidos entre o nível antes e o depois (da espécie final, se evoluiu) e guarda em `runs.state.golpesPendentes`. Nova action `escolherGolpe` (`equipar`, `substituir` ou `ignorar`): o servidor relê o Pokémon no banco, confere a escolha e grava `owned_pokemon.moves`. Na tela, o componente `CartaoNovoGolpe` oferece equipar (se houver vaga) ou escolher qual dos 4 golpes esquecer, ou não aprender. `proximoNpc` e o botão "Próxima luta" ficam bloqueados enquanto houver golpe pendente (igual às evoluções). Só gera pendência se o Pokémon já tem golpes escolhidos; sem escolhas, o padrão automático já inclui o golpe novo. Helpers novos em `lib/golpes.js`: `golpesEquipados` e `resumirGolpe`.
- **NPC escolhe o golpe de maior dano esperado:** `escolherGolpeNpc` em `lib/batalha.js` calcula o dano de cada golpe com `calcularDano` (tipo e STAB, fator aleatório fixo em 0,5), escolhe o maior e sorteia entre empates. Com `100 - chance`% de probabilidade ele ainda sorteia qualquer golpe. A chance vem de `game_config.npc_best_move_chance` (SQL novo, editável em `/admin/config`; sem a chave, o NPC sempre escolhe o melhor). `simularTurno` passou a receber a chance como 3º parâmetro.

**Decisões**
- O estado da batalha fica no Client Component **e** em `runs.state`, para a run poder ser retomada.
- `struggle` lido da PokéAPI para quem não tem golpe de dano; `base_level` fixado no início da run; time da run fixado em `state.membros`.
- Pendências de golpe não resolvidas somem ao finalizar a run; o jogador ainda pode editar os golpes em `/meus-pokemon/[id]`.
- O SQL da chave `game_config.npc_best_move_chance` (ajuste do P1) está em `sql/p1.sql`.

**Problemas encontrados**
- *Chat 2:* nenhum reportado.
- *P1, mal-entendido:* na pergunta sobre o NPC não usar golpe vantajoso, a IA primeiro entendeu que o problema era o golpe do **jogador** (Charmander). Eu corrigi: quem não usou o golpe de água foi o **Squirtle NPC**, cujo golpe era sorteado ao acaso. Só então foi feita a escolha por dano esperado.
- *P1, erro de build:* "the name `golpesEquipados` is defined multiple times" em `app/actions/run.js`. A instrução da IA ficou ambígua e as funções foram importadas de `@/lib/runs` **e** de `@/lib/golpes`. Corrigido deixando só o import de `@/lib/golpes` (essas funções não existem em `lib/runs.js`).

---

## Commit 8: Captura, loja e troca em batalha
**Mensagem:** `feat: adiciona captura de Pokémon, loja de itens e troca durante batalhas`
**Fonte:** P1 (implementação e ajustes).  
**Hash:** [3b63e5cba5a75d6cef25207a086fd9c7a660fdaa](https://github.com/ViniciusL07/pokearena/commit/3b63e5cba5a75d6cef25207a086fd9c7a660fdaa)

**O que mudou**
- **`lib/captura.js`:** `DIFICULDADES`, `taxasDe(cfg)` (lê `catch_rate_*` de `game_config`) e `chanceCaptura` = min(100, taxa da dificuldade × `items.value` da bola). É usado no servidor (cálculo real) e no cliente (mostrar a chance antes de tentar).
- **`app/actions/captura.js`** (`tentarCaptura(runId, indice, chaveBola)`): confere que a run está em `capture`, que a bola existe como `ball` e está no inventário e sorteia no servidor. A ordem é: consome a bola (com checagem da quantidade lida), grava a run com trava de versão e só então cria o `owned_pokemon` (nível do inimigo, golpes padrão) e o `pokedex_entries`. Se algo falhar depois de consumir, a bola é devolvida. O Pokémon não foge.
- **`/captura/[runId]`** (`page.js` + `PainelCaptura`): rota dinâmica restrita (`await params`, `exigirInicial`), só abre com a run em `capture` (senão volta a `/run`). Os derrotados aparecem agrupados por dificuldade (fácil, médio, difícil, lendário) com a chance de cada bola visível. O cartão usa `memo`, os handlers usam `useCallback`.
- **Loja:** `app/actions/loja.js` (`comprarItem`: o preço é lido de `items` no servidor, o saldo é debitado com trava no valor lido, o inventário é atualizado e o dinheiro é devolvido se essa gravação falhar; limite técnico de 99 por compra), `app/loja/page.js` e `components/loja/Loja.js` (bolas e doces). A loja só abre fora de uma run (`active` ou `capture`).
- **`components/Navbar.js`:** passou a escutar o evento `pokearena:perfil` (disparado pela Loja), então o dinheiro atualiza na hora, sem trocar de rota.

**Ajustes incluídos (P1)**
- **Troca de Pokémon durante a luta** (com 2 ou mais no time): `simularTroca` em `lib/batalha.js` e action `trocarPokemon` (só na fase `luta`). Trocar gasta o turno, e o inimigo ataca quem entra. Quando o Pokémon em campo desmaia, entra o primeiro vivo do time. Na tela, `PainelTroca` mostra HP de cada um e desabilita o que está em campo e os desmaiados.
- **Impasse (nenhum golpe causa dano em ninguém, ex.: Fantasma × Normal):** `impasse(a, b)` detecta, e os dois usam **Struggle**. O Struggle passou a ser sem tipo em `calcularDano` (sem STAB e sem tabela de tipos); `golpeEsforco` foi exportada de `lib/runs.js` e `carregarEsforco` em `run.js` desliga a regra se a PokéAPI falhar. A tela mostra um aviso amarelo. `lib/batalha.js` foi reescrito por inteiro (`simularTurno` agora recebe um objeto de opções).
- **Falso "Falha de conexão ou tempo esgotado":** `iniciarRun` e `escolherInicial` não chamam mais `redirect()`; devolvem `{ ok: true }` e o cliente faz `router.push` + `router.refresh()`.
- **Botão "Começar a jogar" da Home:** vai para `/run` se logado e para `/cadastro` se deslogado (`app/page.js` lê a sessão no servidor).
- **Captura:** legenda verde "Já capturado" para espécies que já estão na Pokédex.

**Decisões**
- A captura grava a run com `state.versao` +1 a cada tentativa, igual às demais ações da run, para não haver tentativa duplicada.
- "Já capturado" foi interpretado como espécie já presente na Pokédex do jogador (a IA avisou dessa interpretação).
- A sinergia ainda **não** era aplicada no fim da run; ficou para o commit 9 (usa `state.tamanhoTime`).

**Problemas encontrados**
- `redirect()` dentro de Server Action chamada em `try/catch` do cliente lançava uma exceção interna que caía no `catch` e exibia por milissegundos a mensagem de falha, embora a run e o inicial funcionassem. Resolvido como descrito acima. `FormularioAuth` e `FormularioNovoTime` ainda usam `redirect()` na action; o aviso não foi reportado neles.
- O botão "Começar a jogar" ia para `/cadastro`, que redireciona quem já está logado de volta para a Home, por isso parecia não fazer nada.
- Impasse e ausência de troca foram identificados jogando (Fantasma sem golpe que acerte um Normal obrigava a desistir da run).

---

## Commit 9: Sinergia, ginásios e insígnias
**Mensagem:** `feat: adiciona sinergia, ginásios e insígnias`
**Fonte:** P2 (implementação e ajustes).  
**Hash:** [c5f5f26384e7412f72171e21328c1cc4f81324d3](https://github.com/ViniciusL07/pokearena/commit/c5f5f26384e7412f72171e21328c1cc4f81324d3)

**O que mudou**
- **`lib/fimRun.js`:** `prepararFim(supabase, userId, run, estado, venceu)` devolve `{ info, gravar }`. `info` vira `runs.state.fimInfo` (mensagens da tela final) e `gravar()` só roda depois que a run foi salva com a trava de versão. Cuida da sinergia (run normal) e da insígnia (ginásio). É chamada nos quatro pontos em que a run vai para `capture`: derrota e vitória final em `executarTurno`, derrota em `trocarPokemon` e `desistirRun`.
- **`app/actions/ginasios.js`** (`iniciarGinasio(gymId, timeId)`): o ginásio é uma run `kind 'gym'`, sem doce e sem captura. O servidor confere sessão, run em andamento, ginásio, time, sinergia e treinadores válidos. `total_npcs` = número de treinadores; `base_level` = maior nível do time + `gym_level_offset`; `gyms.trainers` é copiado para `runs.state.treinadores` (editar o ginásio no admin não quebra uma run em andamento). O líder conta como chefe nos multiplicadores de XP e dinheiro.
- **`/ginasios`** (`page.js` + `components/ginasios/PainelGinasios.js`): página restrita e dinâmica com os 8 ginásios, requisitos, treinadores em `<details>` (líder por último), escolha do time e botão de desafio. Cartão em `memo`, desafio em `useCallback`, `isLoading`.
- **`lib/runs.js`:** `montarLutaTreinador({ jogador, treinador, nivel })` e `resumoRun` com `kind` e `gym_id`. `proximoNpc` usa `state.treinadores` quando a run é de ginásio.
- **`TelaBatalha`:** título com `state.rotulo` (treinadores fixos), lista `fimInfo` na tela final e botão "Concluir e voltar aos ginásios" (chama `finalizarRun` e volta a `/ginasios`). `/captura` e `tentarCaptura` passaram a exigir `kind 'normal'`.

**Ajustes incluídos (P2)**
- **Moveset dos treinadores:** `golpesMaisFortes(golpes, nivel, quantidade = 4)` em `lib/golpes.js` escolhe os 4 golpes de dano de maior poder aprendidos até o nível (empate: o mais novo). Usado em `montarLutaTreinador` e `montarTimeNpc`. Antes, o inimigo recebia todos os golpes de dano até o nível. O limite de 4 é regra de golpes do jogo, por isso não vai para `game_config`.
- **Sinergia por time:** a sinergia saiu de `profiles` e passou para `teams.synergy_points` (SQL novo). Só sobe ao **vencer o chefe** de uma run normal, com `state.tamanhoTime >= 6` e o time igual a `state.membros` ao final. Perder, desistir ou editar o time durante a run não dá sinergia. `definirMembros` zera a sinergia quando muda o **conjunto** de Pokémon (reordenar não zera). O ginásio exige a sinergia do time escolhido. Novo `components/BarraSinergia.js`, usado em `/times` (cartão), `/run` (`IniciarRun`) e `/ginasios`.
- **Admin:** "Definir sinergia" passou a gravar em `teams` (todos os times ou um escolhido) e a conferir quantas linhas mudaram, mostrando erro se for zero.
- **Aviso ao trocar membro:** `EditorTime` mostra um aviso amarelo e pede `confirm` ao salvar quando o time tem sinergia > 0 e o conjunto de Pokémon mudou. `definirMembros` devolve `{ ok, zerou }`.
- **Tiers de raridade dos NPCs:** novo tier `very_common` (restrição de `pokemon_catalog.rarity` recriada). `lib/raridade.js` (`TIERS`, `pesosDe`, `tiersLiberados`, `sortearEspecies`): Comum, Raro e Super raro exigem **duas** condições, espécies na Pokédex ≥ X **e** maior nível do time ≥ Y (lido a cada NPC). A chance de cada tier é um peso em `game_config` (`tier_weight_*`), e peso 0 tira o tier. `montarTimeNpc` foi reescrito (`tiersDoJogador` + `sortearEspecies`). `classificacao.js` e `EditorCatalogo` passaram a usar o tier novo. Tudo editável em `/admin/config` (grupo "Raridade dos NPCs").
- **Ginásios em sequência:** o ginásio N exige a sinergia do time **e** a insígnia do ginásio anterior (menor id abaixo, `kind 'gym'`). Checado em `iniciarGinasio` e mostrado nos cartões com ✓/✗.

**Decisões**
- Sinergia como limiar que **não é gasto**; o ganho exige vencer o chefe com time de 6 desde o início.
- A gravação de sinergia e insígnia só acontece depois de salvar a run com a trava de versão, para não duplicar em clique duplo. A sinergia é gravada com trava no valor lido.
- Treinadores fixos ficam em `runs.state.treinadores` (cópia), não são relidos de `gyms` a cada luta.
- A sinergia vale em qualquer término de run **vencida**, e a versão da primeira entrega (qualquer término) foi descartada no ajuste.
- A Elite 4 (id 9) ficou fora deste commit; reaproveita `iniciarGinasio` no commit 10.
- `profiles.synergy_points` ficou sem uso (coluna mantida).

**Problemas encontrados**
- *Etapa pedida com número errado:* o pedido de ajuste citava "etapa 8", mas era a 9. A IA percebeu pelo conteúdo (ginásios e sinergia) e seguiu na 9.
- *Mudança de regra no meio:* a primeira entrega gravava a sinergia em `profiles`, para o jogador. Eu decidi que a sinergia deveria ser do time (zerando ao trocar Pokémon e só ganha no chefe), o que exigiu SQL novo e reescrever `fimRun.js`, `PainelGinasios`, `iniciarGinasio` e o admin.
- *Moveset dos treinadores:* eu perguntei se líderes de nível alto viriam com os melhores golpes. A IA confirmou que **não** (vinham todos os golpes de dano, sorteados) e criou `golpesMaisFortes`.
- *Sinergia do admin não aumentava:* relatei que a ferramenta não alterava a sinergia em nenhuma aba. A IA levantou uma hipótese (filtro `.eq('id', usuário)` no `update` de `teams`, que atualiza 0 linhas sem erro no Supabase) e entregou uma versão que filtra por `user_id`, confere as linhas e dá erro se for zero. A hipótese não foi confirmada pelo código da época. A correção resolveu.
- *Muitos Pokémon raros nas runs:* depois de 10 espécies, os NPCs vinham fortes demais. Resolvido com o tier `very_common`, duas condições por tier e pesos editáveis.
- *SQL desta etapa:* a coluna `teams.synergy_points`, a recriação da restrição de
  `pokemon_catalog.rarity` para aceitar `very_common` e as novas chaves de `game_config` do grupo
  "Raridade dos NPCs" foram executadas primeiro direto no Supabase e depois salvas em `sql/p2.sql`.

---

## Commit 10: Elite 4, evento lendário e jogo zerado
**Mensagem:** `feat: adiciona Elite 4, evento lendário e tela de jogo zerado`
**Fonte:** P3 (implementação e ajustes).  
**Hash:** [1de8f39a7ef3eddb3def29215298e2767e45b1c9](https://github.com/ViniciusL07/pokearena/commit/1de8f39a7ef3eddb3def29215298e2767e45b1c9)

**O que mudou**
- **`lib/elite.js`:** `contarInsignias` (só ginásios `kind 'gym'`), `idsLendarios` (espécies com `rarity 'legendary'` no catálogo), `temLendario`, `nivelElite(maiorNivel, cfg, comLendario)` e `eventoLendarioElegivel` (todas as insígnias e sinergia do time igual ou maior que `synergy_max`). Nenhum número fixo: tudo vem de `game_config`.
- **`app/actions/ginasios.js`:** `iniciarDesafio` passou a ser compartilhado e ganhou `iniciarEliteQuatro(timeId)`. A Elite 4 é uma run `kind 'elite4'` (`gym_id` 9), sem doce e sem captura. Exige todas as insígnias e a sinergia de `gyms.synergy_required` no time escolhido. O nível dos adversários é o maior nível do time + `elite4_level_offset` (+ `elite4_legendary_bonus` se houver um lendário do catálogo no time). O Campeão não recebe `boss_level_bonus`.
- **`/elite-quatro`** (`page.js` + `components/elite/PainelElite.js`): página restrita e dinâmica, com checklist de requisitos (✓/✗), escolha do time, nível dos adversários calculado por time (com aviso de bônus por lendário), contagem de vitórias e lista dos 5 treinadores com sprites. `ListaTreinadores` em `memo` e desafio em `useCallback` com `isLoading`.
- **Evento lendário:** `iniciarRun` sorteia o evento com `legendary_event_chance` % (só se o time tem a sinergia máxima e o jogador tem todas as insígnias) e grava em `runs.legendary_event`. `montarLuta({ eventoLendario })` troca o **último** Pokémon do chefe por um lendário aleatório do catálogo (`state.eventoLendario`). `proximoNpc` repassa `run.legendary_event`. A tela mostra um aviso roxo durante a luta, e o lendário entra na lista de captura, com `catch_rate_legendary` pelo catálogo.
- **`/jogo-zerado`:** página restrita que só abre com os 151 em `pokedex_entries` (senão volta a `/run`), com contadores (espécies, insígnias, vitórias na Elite 4 e em runs normais) e os 151 sprites. `finalizarRun` passou a devolver `{ ok, zerado }`, e `PainelCaptura` e `TelaBatalha` (encerrar sem capturar) redirecionam para ela.
- **Outros arquivos alterados:** `lib/fimRun.js` (mensagem de vitória sobre a Elite 4 e `revalidatePath('/elite-quatro')`), `TelaBatalha` (botão "Concluir e voltar à Elite 4" para qualquer run `kind !== 'normal'`) e `Navbar` (link "Elite 4").

**Ajustes incluídos (P3)**
- **Sinergia por Pokémon removido, em vez de zerar:** `definirMembros` conta os Pokémon do time antigo que não estão na nova lista (removidos ou trocados) e tira `synergy_loss_per_swap` de cada um (padrão 2), com mínimo 0. Só adicionar ou reordenar não custa nada. Devolve `{ ok, perdeu, sinergia }`. `EditorTime` recebe a prop `perdaPorTroca` (lida em `app/times/[id]/page.js`), calcula a perda antes de salvar, avisa em amarelo e pede `confirm`. Os textos de `/times` e `/ginasios` foram atualizados.
- **Sinergia decimal:** `teams.synergy_points` passou de `int` para `numeric(6,2)` (SQL). `fimRun.js` arredonda a 2 casas antes de gravar, e `BarraSinergia` formata com `toLocaleString('pt-BR')`.
- **Struggle configurável:** `golpeEsforco()` passou a ler `game_config.struggle_power` (10) a cada chamada. Só tipo e categoria ficam em cache da PokéAPI.
- **Ordem do time dos NPCs:** `montarTimeNpc` ordena os Pokémon pelo total de stats base (`dados.total`), do mais fraco ao mais forte. Vale só para a run normal; os treinadores fixos de ginásio e Elite 4 seguem a ordem do JSON.
- **Fluxo após o inicial:** `EscolherInicial` e `/iniciar` redirecionam para `/run` (antes `/meus-pokemon`). A tela "Nova run" ganhou os botões "Alterar time" (`/times`) e "Ver meus Pokémon" (`/meus-pokemon`).
- **Dano físico x especial:** verificado, sem alteração. `calcularDano` já usa Atk/Def para golpes `physical` e Sp.Atk/Sp.Def para `special`, pela `damage_class` do golpe.

**Decisões**
- A Elite 4 reaproveita a infraestrutura de ginásio (`iniciarDesafio`, `montarLutaTreinador`, `state.treinadores`). A vitória fica só em `runs` (`kind 'elite4'`, `result 'win'`) e **não** grava `user_badges`: insígnias são só os 8 ginásios.
- O evento lendário é sorteado **uma vez, ao iniciar a run**, e guardado em `runs.legendary_event`. Assim o resultado não muda a cada luta e a run pode ser retomada.
- "Sinergia máxima" do evento = sinergia do **time da run** igual ou maior que `synergy_max` (consequência da sinergia por time, definida no commit 9).
- Valores novos em `game_config` (`synergy_loss_per_swap`, `struggle_power`) em vez de números fixos no código. O código só usa `?? 2` e `?? 10` se a chave não existir.
- "Pokémon mais fortes por último" foi interpretado como a ordem **dentro do time** de cada NPC. A IA avisou dessa interpretação e perguntou se não era outra coisa.
- Os SQLs desta etapa (`ALTER COLUMN teams.synergy_points` para `numeric(6,2)` e as chaves `synergy_loss_per_swap` e `struggle_power`) estão em `sql/p3.sql`.

**Problemas encontrados**
- *Aviso falso sobre `admin.js`:* na entrega da Etapa 10, a IA afirmou que `darDinheiro` estava com o trecho final trocado (atualizando `teams` com uma variável `v` inexistente) e mandou corrigir. O `codigo_atual.txt` mostra `darDinheiro` correto (atualiza `profiles.money`) e `definirSinergia` correta. O aviso foi um erro da IA e **não** exigia mudança.
- *Mudança de regra da sinergia:* na Etapa 10 a sinergia ainda zerava ao trocar membros. Eu pedi a perda de 2 pontos por Pokémon, o que mexeu em `definirMembros`, `EditorTime`, `app/times/[id]/page.js` e nos textos de `/times` e `/ginasios`.
- *Barra de sinergia presa em 0 com `synergy_per_run` = 0,5:* a IA apontou a causa na coluna `teams.synergy_points` ser `int`. O `update` com 0,5 era recusado, e o erro só ia para o `console.error` do servidor. A correção foi o `ALTER COLUMN ... numeric(6,2)`, com arredondamento e formatação. A barra passou a subir com `synergy_per_run` = 0,5 depois da correção.

---

## Commit 11: Ranking, histórico e acabamento
**Mensagem:** `feat: adiciona ranking, histórico e acabamento final`
**Fonte:** P4 (implementação).  
**Hash:** [add0ef278946f54e897123531390399064ea5894](https://github.com/ViniciusL07/pokearena/commit/add0ef278946f54e897123531390399064ea5894)

**O que mudou**
- **`sql/ranking.sql`:** view `public.ranking_jogadores` com `user_id`, `username` e quatro contadores por jogador: `vitorias` (runs `normal` com `result 'win'`), `vitorias_elite` (runs `elite4` vencidas), `insignias` (`user_badges`) e `especies` (`pokedex_entries`). A view **ignora a RLS de propósito**, porque a policy `runs_own` só deixa cada usuário ler as próprias runs e o ranking precisa somar as de todos. Ela não expõe `runs.state`. Há `revoke` para `anon` e `grant select` só para `authenticated`. O linter do Supabase pode avisar sobre "Security Definer View"; o aviso é esperado.
- **Ranking:** `app/ranking/layout.js` (título e abas, que não remontam ao trocar de aba) e `components/SubMenuRanking.js` (`Link` + `usePathname`, com comparação exata porque `/ranking` é prefixo de `/ranking/historico`). `app/ranking/page.js` é uma página restrita e assíncrona que lê a view, com ordenação por `searchParams` (`?ordem=especies|insignias|vitorias`) validada por lista branca. O critério escolhido vem primeiro, os outros desempatam e, por fim, o `username`. Só aparece quem tem espécies > 0, com limite técnico de 100 linhas e o próprio usuário destacado com "(você)". O total de ginásios vem de `gyms` (`kind 'gym'`), sem número fixo.
- **Histórico:** `app/ranking/historico/page.js` lista as runs do próprio usuário, com resumo no topo (runs feitas, vitórias, insígnias e espécies, esses três a partir da view) e paginação por `?pagina=` (`POR_PAGINA = 15`, constante de UI). Cada cartão mostra o desafio (run normal, ginásio ou Elite 4), o resultado, o time, até que luta chegou, XP, dinheiro e, nas runs normais, derrotados e capturados. Runs não finalizadas mostram o link "Continuar esta run". Os nomes de time e ginásio são buscados à parte (`.in('id', ...)`), sem depender de FK embutida; o nome do time aparece como "time excluído" se ele foi apagado.
- **Acabamento:** `app/not-found.js` (404 temático), `app/error.js` (error boundary, Client Component, com "Tentar de novo" e o `digest` do erro) e `app/loading.js` (spinner genérico para as páginas dinâmicas; `/pokemon/[id]` mantém o seu). A Home ganhou a seção "Como funciona" (5 cartões por `.map()` com `key`) e o botão "Ver o ranking" para quem está logado. `app/globals.css` ganhou rolagem suave, foco visível por teclado e `prefers-reduced-motion`.
- **`README.md`:** reescrito com instruções de execução, o mapa das receitas 13 a 21, a nota de que os números do jogo ficam em `game_config`/`items` e a **limitação de segurança** (escritas de XP, nível, dinheiro e inventário feitas por Server Actions sob a sessão do usuário, sem `service_role`; a solução em produção seria RPC `SECURITY DEFINER` ou rotas com `service_role`).

**Decisões**
- Cada página do ranking chama `exigirInicial()` por conta própria; o layout não faz a checagem, porque layouts não são uma barreira confiável de autorização.
- A view devolve só `username` e contadores, para o ranking ficar público entre jogadores logados sem abrir `runs`, `owned_pokemon` ou `profiles.money`.
- Vitória em run conta só run `normal` com o chefe derrotado. A Elite 4 fica em coluna separada, e as runs de ginásio não entram, porque o resultado delas já aparece nas insígnias.
- Parâmetros de URL inválidos não quebram a tela: `?ordem=` fora da lista cai em "Espécies obtidas", e `?pagina=` além do fim volta à primeira página.

**Problemas encontrados:** nenhum erro de build ou de execução reportado neste chat.

---

## Commit 12: TMs e efeitos de golpes
**Mensagem:** `feat: adiciona TMs e efeitos aos golpes de dano`
**Fonte:** P5 (implementação e ajustes).  
**Hash:** [4a7400aac0c5d055f4abbec2ff38635282204986](https://github.com/ViniciusL07/pokearena/commit/4a7400aac0c5d055f4abbec2ff38635282204986)

**O que mudou**
- **Voltar do Buscador:** o `BuscadorPokemon` passou a linkar `/pokemon/[id]?de=buscar`. O novo `components/NavegacaoPokemon.js` (Client Component dentro de `Suspense`, com `NavegacaoPadrao` como *fallback*) lê `?de` e monta o "← Buscador" ou "← Pokédex" e o Anterior/Próximo mantendo a origem. A página `/pokemon/[id]` continua estática, porque não lê `searchParams`.
- **TMs:**
  - `sql/tms.sql`: `tm_catalog` (preço editável, com RLS de leitura para logados e escrita só admin) e `user_tms` (TMs compradas, com RLS por dono). Os preços iniciais das 24 TMs de dano do Fire Red são editáveis depois.
  - `lib/tms.js`: `TM_POR_GOLPE`, `tmsDoJogador`, `golpesDeTmPossuidos` e `detalhesDosGolpesTm`.
  - `obterPokemonCompleto` passou a devolver `tms` (método `machine` do Fire Red, com reserva em `emerald` e `ruby-sapphire`).
  - Aba **"Golpes por TM"** em `AbasPokemon`, com ✓ nas já compradas (em `/meus-pokemon/[id]`).
  - `golpesDeDano` e `golpesEquipados` aceitam golpes `extras`; `salvarPersonalizacao`, `escolherGolpe`, `montarTimeJogador` e `aplicarXp` passaram a considerar as TMs do jogador. O padrão automático e os NPCs nunca usam TM.
  - `EditorPokemon` mostra o selo da TM e o efeito do golpe.
- **Loja de TMs:** `app/loja/layout.js` com `SubMenuLoja` (abas "Bolas e doces" e "TMs"), `/loja/tms` (página restrita, que lê o catálogo no Supabase e os detalhes dos golpes na PokéAPI), `LojaTms` (busca, filtro por tipo, "ocultar já compradas", `memo` e `useCallback`) e a Server Action `comprarTm`.
- **Admin de TMs:** `/admin/tms` (`EditorTms`, com filtro e "mesmo preço para os visíveis") e `salvarPrecosTms`, mais os atalhos em `SubMenuAdmin` e no painel `/admin`.
- **Efeitos de golpe** (`lib/golpes.js` `golpeDaPokeApi`, `lib/batalha.js` reescrito):
  - **Prioridade**, lida de `move.priority` (Quick Attack).
  - **Vários acertos**, lidos de `meta.min_hits`/`max_hits`, com sorteio uniforme (Double Kick, Fury Swipes).
  - **Autodestruição** (Self-Destruct e Explosion).
  - **Recuo** e **dreno**, lidos de `meta.drain`.
  - **Golpes de 2 turnos**: Fly e Dig deixam o usuário fora de alcance.
  - **Recarga**: o Hyper Beam faz o usuário perder o turno seguinte se acertar.
  - **Focus Punch**: falha se o usuário perder HP antes de agir.
  - Trocar de Pokémon cancela carga e recarga.
  - `TelaBatalha` mostra badges de carga, fora de alcance e recarga, o botão "Continuar" e a coluna "Efeito" nas tabelas de golpes.
- **TMs restantes:** `sql/tms_extras.sql` acrescenta TM01 Focus Punch, TM15 Hyper Beam, TM22 Solar Beam e TM28 Dig, chegando a 28 TMs de dano.

**Ajustes incluídos (P5)**
- Correção do bug dos golpes por nível (ver "Problemas encontrados"): `lib/pokemonDetalhe.js` e `components/AbasPokemon.js` foram reescritos por inteiro, e `montarTms` ganhou `try/catch`.
- Coluna "Efeito" nas tabelas de golpes por nível e por TM.

**Decisões**
- A TM é **comprada uma vez e permanente** e vale para todo Pokémon compatível. Só entram TMs de golpes de dano, da lista do Fire Red.
- Os preços ficam em `tm_catalog` (nenhum valor fixo no código além dos preços iniciais do SQL).
- Dados de prioridade, acertos, recuo e dreno vêm da PokéAPI. Autodestruição, 2 turnos, recarga, invulnerabilidade e Focus Punch ficam em listas por nome em `lib/golpes.js`, porque a PokéAPI não os marca (não são números de balanceamento).
- Se os dois lados desmaiam juntos no último Pokémon (por exemplo, Explosion), conta como vitória do jogador.
- O NPC só usa golpes de autodestruição no sorteio aleatório (ou se for o único golpe) e divide o dano esperado por 2 nos golpes de 2 turnos e de recarga.
- Os campos novos do combatente (`carga`, `recarga`, `invulneravel`) são opcionais, então runs antigas continuam funcionando.
- Dream Eater funciona como dreno comum, porque o jogo não tinha status de sono.
- Hyper Beam, Solar Beam, Dig e Focus Punch ficaram fora na primeira entrega, porque seriam golpes fortes e sem desvantagem sem os efeitos. Entraram na segunda, junto dos efeitos.
- Ficou sem implementar: status, críticos, precisão/falhas e clima.

**Problemas encontrados**
- *Golpes por nível sumiram:* depois da primeira entrega, a aba "Golpes por nível" apareceu vazia em todos os Pokémon, na Pokédex, no buscador e em Meus Pokémon.
  - A IA não identificou uma causa única. As hipóteses foram uma troca manual aplicada no lugar errado em `pokemonDetalhe.js` ou `AbasPokemon.js`, ou um erro silencioso na montagem das TMs.
  - A correção foi reescrever os dois arquivos por inteiro e isolar `montarTms` em `try/catch`. A causa real não foi confirmada pelo código.
  - Resultado após a correção: Resolveu o problema.
- *Escopo dos efeitos:* na primeira entrega, a IA implementou só prioridade, vários acertos e autodestruição. Recuo, dreno, golpes de 2 turnos e recarga (e as 4 TMs que dependiam deles) vieram numa segunda rodada, a pedido meu.
- *Edição manual de arquivos longos:* a primeira entrega usou várias instruções de "troque X por Y" em `pokemonDetalhe.js`, `runs.js` e `AbasPokemon.js`, e uma delas é a suspeita do bug acima. Na segunda rodada, os arquivos mais sensíveis foram entregues completos.

---

## Commit 13: Move Tutors, acertos animados e golpes de status
**Mensagem:** `feat: adiciona MoveTutors, acertos animados e golpes de status`
**Fonte:** P6 (implementação). Aparece como "Etapa 12" nas notas.  
**Hash:** [a85b52b0668b3936a2a4647db0f06e71ab962d80](https://github.com/ViniciusL07/pokearena/commit/a85b52b0668b3936a2a4647db0f06e71ab962d80)

**O que mudou**
- **SQL `sql/status_hm_tutores.sql`:**
  - Chaves `status_*` em `game_config` (grupo "Status", editáveis em `/admin/config`): turnos de sono, chance de descongelar, chance e Speed da paralisia, dano e ataque da queimadura, dano do veneno, turnos e chance da confusão e poder do golpe na confusão.
  - HMs em `tm_catalog` como 101 a 107 (HM05 Flash ficou de fora) e Toxic como TM06. O script remove os CHECKs antigos de `tm_catalog` e `user_tms`, para aceitar números acima de 99.
  - Tabelas `tutor_catalog` (preço, espécies mínimas, insígnias mínimas e `sort_order`) e `user_tutors`, com RLS (leitura para logados, escrita só admin no catálogo e por dono em `user_tutors`). Já vêm 11 golpes: Mega Punch, Thunder Wave, Mega Kick, Body Slam, Dream Eater, Double-Edge, Rock Slide, Explosion, Frenzy Plant, Blast Burn e Hydro Cannon.
- **`lib/status.js` (novo):** rótulos, frases, imunidades por tipo (fogo não queima, gelo não congela, veneno e aço não envenenam, elétrico não paralisa) e `statusDe(cfg)`, que lê os números de `game_config`. Os valores padrão só valem se a chave não existir.
- **`lib/golpes.js` (reescrito):**
  - `golpeDaPokeApi` guarda `ailment`, `ailmentChance` (de `meta.ailment_chance`, sempre 100 em golpe de status puro) e `exigeSono`.
  - `usavel()` e `golpesDeDano` aceitam golpes de status.
  - O padrão automático, `golpesMaisFortes` e os NPCs continuam usando só golpes com poder.
  - `rotuloTm` (TM/HM) e `chaveTutor` passaram a ficar aqui.
  - Frenzy Plant, Blast Burn e Hydro Cannon entraram na lista de recarga.
- **`lib/tms.js` e `lib/pokemonDetalhe.js`:**
  - `TM_POR_GOLPE` ganhou os HMs e o Toxic, e `TUTORES` lista os golpes de tutor aceitos.
  - `montarTms` passou a devolver TMs/HMs (`tm` = número) e tutores (`tm: null`, `tutor: true`) na mesma lista `dados.tms`.
  - `tmsDoJogador` devolve um único `Set` com números e `'tutor:<golpe>'`. Por isso `salvarPersonalizacao`, `escolherGolpe`, `aplicarXp` e `montarTimeJogador` não precisaram mudar.
- **`lib/batalha.js` (reescrito):**
  - Sono, congelamento, paralisia e confusão podem fazer o Pokémon perder a vez.
  - A paralisia reduz a Speed e a queimadura reduz o ataque físico.
  - Queimadura e veneno tiram % do HP máximo no fim do turno (`efeitosFinais`).
  - Golpes de status puro aplicam o status. Efeitos secundários usam a chance vinda da PokéAPI (Flamethrower, Thunder, Blizzard, Sludge etc.).
  - Dream Eater só funciona contra alvo dormindo, e o impasse passou a considerá-lo golpe inútil sem sono.
  - Trocar de Pokémon limpa a confusão.
- **Acertos animados:**
  - `simularTurno` e `simularTroca` gravam `estado.passos` (`{ lado, idx, hp, logAte }`) em cada acerto, dreno, recuo, dano de status e autodano de confusão, e marcam `estado.animar` quando há golpe de vários acertos.
  - `TelaBatalha.chamar(acao, { animar: true })` toca os passos num estado temporário (`vista`), com 800 ms entre eles (`ATRASO_ACERTO_MS`, constante só visual). Depois aplica o estado final do servidor.
  - A lógica continua numa única chamada à Server Action; o `proximoNpc` zera `passos` e `animar`.
- **Loja e admin:**
  - `comprarTutor` (exige espécies na Pokédex e insígnias, débito com trava no saldo e devolução do dinheiro se falhar), `/loja/tutores` com `LojaTutores` (`memo`, `useCallback`, `isLoading`) e a aba "Move Tutors" em `SubMenuLoja`.
  - `salvarTutores`, `/admin/tutores` com `EditorTutores` e os atalhos em `SubMenuAdmin` e no painel `/admin`.
  - `comprarTm` e `salvarPrecosTms` passaram a aceitar números até 200 (por causa dos HMs).
- **Telas:**
  - `AbasPokemon` ganhou a aba "Move Tutors" e a aba "Golpes por TM/HM".
  - `EditorPokemon` mostra o selo TM/HM/Tutor e "Status" nos golpes sem poder.
  - `TelaBatalha` mostra badges de status e de confusão nos combatentes.
  - `LojaTms` e `EditorTms` passaram a usar o `rotuloTm` compartilhado.

**Decisões**
- Todos os números dos status ficam em `game_config`. A chance do efeito de cada golpe vem da PokéAPI, não do código.
- Os tutores usam a mesma estrutura das TMs (compra única e permanente, vale para todo Pokémon compatível). Os requisitos ficam em `tutor_catalog`, editáveis no admin.
- Os NPCs e o padrão automático continuam só com golpes de dano. Golpes de status só entram se o jogador equipar. Um time com apenas golpes de status ganha Struggle para a luta não travar.
- Dream Eater deixou de funcionar como dreno comum (decisão do commit 12) e passou a exigir o alvo dormindo, como o aluno pediu.
- O estado de sono, congelamento etc. fica no combatente (`status`, `sono`, `confuso`) e é zerado entre NPCs, porque o time é recriado a cada luta.
- Ficou fora: golpes de status sem `ailment` (Swords Dance, Flash, Counter, Seismic Toss), flinch, NPCs usando golpes de status, precisão e críticos.

**Problemas encontrados**
- Nenhum erro de build ou de execução foi reportado neste chat. A entrega foi escrita sem rodar o código, e o resultado dos testes não foi registrado aqui.
- Cuidado com o SQL: ele apaga **todos** os CHECKs de `tm_catalog` e `user_tms`, não só o de 1 a 99, para aceitar os HMs (101 a 107).
- `/pokemon/[id]` é SSG, então a nova aba "Move Tutors" só aparece depois de gerar o build de novo (`next build`).

---

## Commit 14: Pokédex por evolução, XP por inimigo e golpes herdados
**Mensagem:** `feat: adiciona Pokédex por evolução, XP por inimigo derrotado e golpes herdados das pré-evoluções`
**Fonte:** P8 (implementação e ajustes). Aparece como "Ajustes finais 2" nas notas.  
**Hash:** [54dcb79f45186c3fc9d4300a5665342dd889f86d](https://github.com/ViniciusL07/pokearena/commit/54dcb79f45186c3fc9d4300a5665342dd889f86d)

**O que mudou**
- **Pokédex libera as formas anteriores:** `lib/pokedex.js` (novo) com `especiesComAnteriores(id)` (linha direta da cadeia evolutiva da PokéAPI até o Pokémon, só espécies 1-151, com cache em memória) e `registrarNaPokedex(supabase, userId, ids)`, que registra o Pokémon e os antecessores com `upsert`. Passou a ser usado em `tentarCaptura`, `aplicarRecompensas` (`lib/runs.js`), `escolherEvolucao` e `liberarPokemon` (uma espécie). Nova Server Action `sincronizarPokedex()` e o bloco "Completar a Pokédex pelas evoluções" em `FerramentasTeste`, para consertar contas já existentes (não cria Pokémon).
- **Reset completo:** `resetarProgresso` passou a apagar também `user_tms` e `user_tutors`.
- **Tentativas de rede:** `lib/supabase/fetch.js` (novo, `fetchComTentativas`) usado em `lib/supabase/server.js`. Repete até 2 vezes (300 ms e 900 ms) só falhas em que a requisição nem saiu (`ENOTFOUND`, `EAI_AGAIN`, `ECONNREFUSED`, `ETIMEDOUT`, `UND_ERR_CONNECT_TIMEOUT`). `ECONNRESET` só é repetido em GET/HEAD, para nunca duplicar uma run ou uma compra.
- **XP por inimigo derrotado (estilo jogos originais):**
  - `runs.state.xpLuta` guarda os níveis dos inimigos derrotados e o XP é aplicado **ao fim da luta** (vitória, derrota ou desistência). Perder depois de derrotar parte do time inimigo agora rende XP.
  - `lib/jogoRegras.js` ganhou `xpPorInimigo(nivelInimigo, nivelPokemon, cfg, chefe)` = nível do inimigo × `xp_per_enemy_level` × (`boss_xp_multiplier` se chefe) × ((2N+10)/(N+Np+10))^`xp_level_gap_exponent`. Quem tem nível menor ganha mais e quem tem nível maior ganha menos. Com expoente 0, todos ganham igual.
  - `calcularRecompensas` (`lib/runs.js`) calcula o ganho **de cada membro** e `aplicarXp` recebe esse valor. O doce soma o bônus em % no total. O dinheiro continua só por NPC vencido.
  - `app/actions/run.js` ganhou o helper `concluirTurno`, usado por `executarTurno` e `trocarPokemon`. `desistirRun` também aplica o XP dos inimigos já derrotados na luta atual.
  - `TelaBatalha` mostra o card azul "Experiência da luta" na derrota, e o texto passou a dizer "XP base".
- **Golpes herdados das pré-evoluções:** `herdarGolpes` em `lib/pokemonDetalhe.js` junta em `dados.golpes` os golpes por nível (Fire Red) de todas as pré-evoluções, marcados com `herdadoDe`. Como jogador, NPCs, ginásios, Elite 4, `golpesPadrao`, `golpesMaisFortes` e `aplicarXp` leem `dados.golpes`, nenhuma action precisou mudar. `AbasPokemon` mostra "herdado de X".

**Decisões**
- Um golpe herdado só entra se o Pokémon **não o aprende por conta própria em nenhum nível**. Entre os herdados fica o de menor nível.
- O XP novo ficou configurável por `xp_level_gap_exponent` (padrão 2,5; 0 desliga) e o rótulo de `xp_per_enemy_level` passou a "por Pokémon inimigo".
- O XP é aplicado no fim da luta (e não a cada inimigo) para reaproveitar o fluxo de evolução e de golpes pendentes entre as lutas.
- A busca das cadeias evolutivas usa o `buscarCache` que já existia, sem biblioteca nova.
- O SQL desta etapa está em `sql/ajustes_finais.sql`.

**Problemas encontrados**
- *Haunter não liberado (Gastly → Haunter → Gengar):* a IA não achou a causa só pelo código, porque `aplicarXp` já empilhava as duas evoluções. A causa **não foi confirmada**. O `registrarNaPokedex` torna a causa irrelevante (registrar o Gengar registra os antecessores) e `sincronizarPokedex` conserta contas antigas.
- *`TypeError: fetch failed` e lentidão após 40 min a 1 h de jogo:* o erro veio do `insert` da run no Supabase, não da PokéAPI. A causa (internet, DNS, Supabase ou modo `dev`) **não foi confirmada**. A IA entregou as tentativas automáticas e a sugestão de olhar o `cause.code` no terminal e testar com `npm run build && npm start`. O resultado dos testes não foi registrado neste chat.
- *Golpes herdados repetidos (primeira versão):* a regra inicial só barrava o herdado se o Pokémon o aprendesse no mesmo nível ou antes. Por isso o Gengar mostrava Dream Eater no nível 28 (herdado) e no 31 (próprio), e Shadow Ball no 36 e no 45. Percebi jogando e pedi a correção. A IA trocou a regra para "nunca herdar o que o Pokémon aprende por conta própria".
- *Bug antigo corrigido de passagem:* segundo a IA, se um inimigo se autodestruísse durante a troca de Pokémon, a vitória era tratada como derrota. O `concluirTurno` unificou o tratamento.
- A entrega foi escrita **sem rodar o código**; os testes foram só meus.
- *Pendência:* a IA recomendou reduzir `xp_per_enemy_level` (de 12 para cerca de 3 a 4) por causa da nova regra por inimigo. O ajuste fica por conta do admin e não foi registrado.
- `/pokemon/[id]` é SSG, então a marcação "herdado de" só aparece depois de gerar o build de novo (`next build`).

---

## Scripts SQL

Todos os scripts estão na pasta `sql/`. Os quatro primeiros foram executados direto no editor do
Supabase durante o desenvolvimento e só depois salvos como arquivo; os demais já foram salvos quando
os chats os geraram. A ordem de execução é a da tabela.

| Ordem | Script | Commit | Conteúdo |
|---|---|---|---|
| 1 | `sql/chat1.sql` | antes do 0 (chat 1) | Schema base: tabelas, RLS, trigger de perfil e dados iniciais |
| 2 | `sql/p1.sql` | 7 (P1) | `game_config.npc_best_move_chance` |
| 3 | `sql/p2.sql` | 9 (P2) | `teams.synergy_points` (int), CHECK de `pokemon_catalog.rarity` com `very_common` e chaves de raridade dos NPCs |
| 4 | `sql/p3.sql` | 10 (P3) | `teams.synergy_points` para `numeric(6,2)`, `synergy_loss_per_swap` e `struggle_power` |
| 5 | `sql/ranking.sql` | 11 (P4) | View `ranking_jogadores` |
| 6 | `sql/tms.sql` | 12 (P5) | `tm_catalog` e `user_tms` |
| 7 | `sql/tms_extras.sql` | 12 (P5) | TM01, TM15, TM22 e TM28 |
| 8 | `sql/status_hm_tutores.sql` | 13 (P6) | Chaves `status_*`, HMs, Toxic, `tutor_catalog` e `user_tutors` |
| 9 | `sql/ajustes_finais.sql` | 14 (P8) | Chave `xp_level_gap_exponent` e novo rótulo de `xp_per_enemy_level` |

O estado final do banco (colunas e policies RLS) está em [banco_schema.md](banco_schema.md).
Triggers e constraints CHECK não aparecem nele; estão nos scripts acima.