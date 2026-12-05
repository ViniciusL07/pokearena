# PokéArena

Jogo roguelike com os 151 Pokémon da 1ª geração (trabalho de Programação Web).
Stack: Next.js 16 (App Router, JavaScript), Tailwind v4, Supabase (Auth + Postgres + RLS) e PokéAPI.

## Como rodar
1. `npm install`
2. Crie `.env.local` com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. No Supabase: Email/Senha ativo, "Confirm email" desativado, tabelas e RLS criadas e `sql/ranking.sql` executado.
4. Desenvolvimento: `npm run dev`. Para testar a geração estática (`/pokemon/[id]`): `npm run build && npm start`.
5. Para ser admin, rode no SQL Editor: `update profiles set is_admin = true where username = 'seu_usuario';`

## Receitas 13 a 21
| Receita | Onde |
|---|---|
| 13/14/15 Layouts, Link, componentes | `app/layout.js` + Navbar, layouts de `pokedex`, `times`, `meus-pokemon`, `admin`, `ranking` |
| 16 Server Components + searchParams | `app/pokedex/page.js`, `app/ranking/*` |
| 17 `next/form` | `app/pokedex/layout.js` |
| 18 Client Components, `memo`, `useCallback` | `components/BuscadorPokemon.js`, `components/run/TelaBatalha.js` |
| 19 Route Handler | `app/api/pokemon/route.js` |
| 20 Server Actions | `app/actions/*` |
| 21 Rota dinâmica, `loading.js`, SSG, `next/image` | `app/pokemon/[id]/*`, `next.config.mjs` |

Autenticação (Supabase), CRUD completo (times) e páginas restritas (`/times`, `/run`, `/admin`...) conferidos no servidor.

## Regras do jogo configuráveis
Nenhum número de balanceamento fica no código: tudo vem das tabelas `game_config` e `items`
(editáveis em `/admin`; cache de 10 s em `lib/config.js`).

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