# PokéArena

Jogo roguelike com os 151 Pokémon da 1ª geração, feito como trabalho de **Programação Web**.
Você escolhe um inicial, monta times, enfrenta NPCs em *runs*, captura Pokémon, compra itens,
conquista insígnias, vence a Elite 4 e tenta completar a Pokédex.

- **Aluno:** Vinícius Linhares Queiroz
- **Universidade:** UFRN - Campus Caicó
- **Professor / Disciplina:** Fabricio Vale De Azevedo Guerra | DCT1109 - PROGRAMAÇÃO WEB - T01 (2026.2)
- **Repositório:** https://github.com/ViniciusL07/pokearena
- **Deploy:** https://pokearenabr.vercel.app/

**Stack:** Next.js 16 (App Router, JavaScript, sem TypeScript), React 19, Tailwind v4,
Supabase (Auth + Postgres + RLS) e PokéAPI.

## Documentação do processo
- [Histórico de commits e evolução do projeto](docs/HISTORICO_COMMITS.md)
- [Registro das interações com a IA (prompts)](docs/REGISTRO_PROMPTS_IA.md)
- [Esquema do Banco de dados](docs/banco_schema.md)
- [A "memória" do projeto entre chats](docs/notas_do_projeto.md)
- [Resumo das receitas 13 a 21 usada pelos chats](docs/Resumo_receitas_13-21.txt)
- [Projeto com um roteiro do que seguir para os chats](docs/Projeto_com_roteiro_em_etapas.txt)
- [Scripts SQL do banco](sql/) (ordem de execução na seção "Configuração do Supabase")

---

## Requisitos da disciplina

| Requisito | Onde está |
|---|---|
| Usar os assuntos das receitas 13 a 21 | Tabela da próxima seção |
| Banco de dados Supabase | Postgres com RLS; clientes em `lib/supabase/*` |
| API própria (Route Handler) | `app/api/pokemon/route.js` |
| Server Actions | `app/actions/*` (auth, times, pokemon, run, captura, loja, ginasios, admin) |
| CRUD completo | **Times**: criar, listar, renomear, alterar formação e excluir (`/times`, `/times/[id]`) |
| Autenticação | Supabase Auth (e-mail/senha): `/login`, `/cadastro`, logout na Navbar |
| Página restrita | `/iniciar`, `/meus-pokemon`, `/times`, `/run`, `/captura`, `/loja`, `/ginasios`, `/elite-quatro`, `/ranking` e `/admin` (esta também exige `is_admin`). A checagem é feita no servidor. |

## Receitas 13 a 21

| Receita | Conteúdo | Onde |
|---|---|---|
| 13/14/15 | Layouts, `Link`, componentes com props e `.map()` com `key` | `app/layout.js` + `components/Navbar.js`; layouts de `pokedex`, `times`, `meus-pokemon`, `loja`, `ranking`, `admin` |
| 16 | Server Components `async`, `fetch` e `searchParams` | `app/pokedex/page.js`, `app/ranking/page.js`, `app/ranking/historico/page.js` |
| 17 | `next/form` dentro do `layout.js` | `app/pokedex/layout.js` |
| 18 | Client Components, `useState`, `isLoading`, `memo`, `useCallback` | `components/BuscadorPokemon.js`, `components/run/TelaBatalha.js` |
| 19 | Route Handler com filtros por query string | `app/api/pokemon/route.js` (consumido por `/buscar`) |
| 20 | Server Actions (`'use server'`) | `app/actions/*` |
| 21 | Rota dinâmica, `loading.js`, `generateStaticParams` (SSG) e `next/image` | `app/pokemon/[id]/*`, `next.config.mjs` |

---

## Instalação

Pré-requisitos: Node.js 20+ e uma conta gratuita no [Supabase](https://supabase.com).

```bash
git clone https://github.com/ViniciusL07/pokearena.git
cd pokearena
npm install
```

### Variáveis de ambiente
Crie `.env.local` na raiz do projeto:

```
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua_chave_publishable
```

Use apenas a chave **publishable**. O projeto **não usa** `service_role`; a segurança é feita por RLS.

### Configuração do Supabase
1. **Authentication > Providers:** deixe *Email* ativo e **desative "Confirm email"**.
2. **Data API:** deixe ativa.
3. No **SQL Editor**, rode os scripts da pasta `sql/` nesta ordem (cada um depende dos anteriores):
   1. `sql/chat1.sql`: schema base (tabelas, RLS, trigger de perfil e dados iniciais de `game_config`, `items`, `pokemon_catalog` e `gyms`).
   2. `sql/p1.sql`: chave `npc_best_move_chance` em `game_config`.
   3. `sql/p2.sql`: `teams.synergy_points`, tier `very_common` em `pokemon_catalog.rarity` e chaves de raridade dos NPCs.
   4. `sql/p3.sql`: `teams.synergy_points` como `numeric(6,2)`, `synergy_loss_per_swap` e `struggle_power`.
   5. `sql/ranking.sql`: view `ranking_jogadores`.
   6. `sql/tms.sql`: TMs.
   7. `sql/tms_extras.sql`: TMs extras (Focus Punch, Hyper Beam, Solar Beam, Dig).
   8. `sql/status_hm_tutores.sql`: chaves de status, HMs e Move Tutors.
   9. `sql/ajustes_finais.sql`: chave `xp_level_gap_exponent` (diferença de nível no XP). vem do chat P8
4. Tabelas usadas: `profiles`, `teams`, `team_members`, `owned_pokemon`, `pokedex_entries`,
   `inventory`, `items`, `game_config`, `pokemon_catalog`, `gyms`, `user_badges`, `runs`,
   `battles`, `tm_catalog`, `user_tms`, `tutor_catalog`, `user_tutors` e a view `ranking_jogadores`.

> **Sobre os scripts:** `chat1`, `p1`, `p2`, `p3` e `p8` são os nomes dos chats da IA que geraram cada
> script (ver [docs/REGISTRO_PROMPTS_IA.md](docs/REGISTRO_PROMPTS_IA.md)). Eles foram executados
> primeiro direto no editor do Supabase e só depois salvos na pasta, então a ordem acima é a
> cronológica do desenvolvimento. O estado final de colunas e policies RLS está em
> [docs/banco_schema.md](docs/banco_schema.md); triggers e constraints CHECK estão nos scripts.
> A lista de chaves de `game_config` está em `docs/Projeto_com_roteiro_em_etapas.txt` e
> `docs/notas_do_projeto.md`.

### Rodar
```bash
npm run dev            # desenvolvimento em http://localhost:3000
npm run build && npm start   # produção (necessário para ver o SSG de /pokemon/[id])
```

### Virar administrador
Cadastre-se normalmente e rode no SQL Editor:
```sql
update profiles set is_admin = true where username = 'seu_usuario';
```
O link **Admin** aparece na Navbar.

### Primeira configuração (recomendado)
Em `/admin/catalogo`, clique em **Classificar automaticamente** para definir raridade e
dificuldade de captura dos 151 Pokémon (os lendários já vêm marcados). Pode demorar alguns
segundos na primeira vez, pois consulta a PokéAPI.

---

## Como jogar

1. **Cadastre-se** e entre. Ao acessar qualquer página do jogo sem inicial, você vai para `/iniciar`.
2. **Escolha seu inicial** (Bulbasaur, Charmander ou Squirtle). Os outros dois ficam bloqueados.
   Ele nasce no nível inicial e já entra no time "Meu Time".
3. **Meus Pokémon:** veja nível, XP, stats, golpes e evolução. Escolha a habilidade (só
   informativa) e até 4 golpes entre os aprendidos (golpes de TM/HM e tutor, depois de
   comprados, também aparecem aqui).
4. **Times:** crie, renomeie, reordene e exclua times de até 6 Pokémon.
5. **Run** (`/run`): escolha um time e, se quiser, um doce (aumenta o XP da run). Você enfrenta
   vários NPCs em sequência; o último é o chefe.
   - Escolha golpes, ou troque de Pokémon (gasta o turno).
   - Entre as lutas, o time é curado totalmente. Vencer dá XP (para todo o time) e dinheiro.
   - Pokémon evoluem sozinhos (se houver mais de uma opção, você escolhe) e podem aprender golpes novos.
   - Perder ou desistir encerra a run, mas você mantém o XP e o dinheiro já ganhos.
6. **Captura** (`/captura/[runId]`): ao fim da run normal, use bolas nos Pokémon derrotados.
   Cada uso é uma tentativa e eles não fogem. A chance aparece antes de tentar.
7. **Loja** (só fora de run): bolas e doces, **TMs/HMs** e **Move Tutors** (estes exigem
   espécies na Pokédex e insígnias).
8. **Sinergia:** vencer o chefe de uma run **com um time de 6** (sem alterá-lo durante a run)
   aumenta a sinergia **daquele time**. Remover ou trocar Pokémon do time reduz a sinergia.
9. **Ginásios** (`/ginasios`): cada ginásio exige uma sinergia mínima e a insígnia do ginásio
   anterior. Vencer o líder dá a insígnia.
10. **Elite 4** (`/elite-quatro`): exige todas as insígnias e a sinergia pedida. Levar um
    lendário no time aumenta o nível dos adversários.
11. **Evento lendário:** com todas as insígnias e sinergia máxima, cada run normal tem uma
    chance de o chefe trazer um Pokémon lendário, que pode ser capturado.
12. **Jogo zerado:** ter os 151 na Pokédex abre a tela final.
13. **Ranking** (`/ranking`): espécies, insígnias e vitórias; o histórico das suas runs fica em `/ranking/historico`.

### Batalha (resumo das regras)
Stats e dano seguem a fórmula simplificada do projeto (STAB, tabela de tipos moderna, físico/especial,
fator aleatório). Estão implementados: prioridade, golpes de vários acertos, recuo, drenagem,
autodestruição, golpes de 2 turnos, recarga, Focus Punch, status (sono, queimadura, veneno,
paralisia, congelamento, confusão) e Struggle em caso de impasse. **Não há** críticos nem
precisão/falhas. Os NPCs só usam golpes de dano.

---

## Tudo é configurável (sem números fixos no código)
Todos os números do jogo (XP, dinheiro, níveis, chances de captura, sinergia, raridade dos NPCs,
status etc.) vêm das tabelas `game_config` e `items`, editáveis em `/admin` (cache de 10 s em
`lib/config.js`).

### Área admin (`/admin`)
Configurações, itens, catálogo (raridade e dificuldade, com classificação automática), preços de
TMs e tutores, ginásios (JSON de treinadores com validação) e **Ferramentas de teste**
(dar dinheiro, definir sinergia/nível, liberar Pokémon, completar a Pokédex pelas evoluções, dar insígnias, resetar progresso, que também apaga TMs e tutores).
Todas as ações verificam `is_admin` no servidor.

---

## Estrutura de pastas
```
app/         rotas (App Router), actions/ (Server Actions), api/ (Route Handler)
components/  componentes de interface (admin/, run/, loja/, captura/, ginasios/, elite/)
lib/         regras do jogo, batalha, configuração, integração PokéAPI e utilitários Supabase
sql/         scripts do banco (chat1, p1, p2, p3, ranking, tms, tms_extras, status_hm_tutores, ajustes_finais)
docs/        histórico de commits, registro de prompts, esquema do banco, notas e roteiro do projeto
proxy.js     renovação da sessão Supabase (Next 16, substitui middleware.js)
```

---

## Limitação de segurança conhecida
O jogo grava XP, nível, dinheiro e inventário por **Server Actions que usam a sessão do próprio
usuário** (chave publishable + RLS), sem `service_role`. As policies precisam permitir que o
usuário atualize os próprios registros (`profiles.money`, `owned_pokemon.level/xp`, `inventory`...).
Por isso, um usuário mal-intencionado poderia chamar a Data API do Supabase diretamente com o
token da própria sessão e alterar esses valores, ignorando as regras do jogo. As Server Actions
validam a entrada, mas a RLS não consegue validar regras de jogo.
Em produção, o correto seria mover as escritas sensíveis para funções SQL `SECURITY DEFINER`
(RPC) ou para rotas de servidor com `service_role`, removendo o `UPDATE` direto das tabelas.
Outros pontos: `is_admin` só muda via SQL; a view `ranking_jogadores` ignora a RLS de propósito
e expõe apenas `username` e contadores.

---

## Créditos
Dados dos Pokémon: [PokéAPI](https://pokeapi.co). Sprites: repositório PokeAPI/sprites.
Pokémon é marca da Nintendo/Game Freak; projeto sem fins comerciais, feito para fins acadêmicos.