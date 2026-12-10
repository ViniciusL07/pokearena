# Notas do projeto PokéArena

## Estado
Etapas 0 a 12 prontas e testadas.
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

## Ajuste da Etapa 7 (golpes na run e NPC esperto)
- runs.state.golpesPendentes = [{ ownedId, nome, golpe, atuais }] (golpe/atuais: chave, nome, tipo, poder, categoria, nivel). Ausente em runs antigas: usar `?? []`.
- aplicarXp só gera pendência se o Pokémon tem golpes escolhidos (owned_pokemon.moves não vazio); com moves vazio o padrão (4 mais recentes) já inclui o golpe novo.
- Golpes novos vêm da espécie final (depois de evoluir) com nivelAntes < nível do golpe <= nível atual. Se a evolução tiver escolha pendente, vale a espécie anterior.
- escolherGolpe(runId, versao, ownedId, chaveNova, decisao, chaveSubstituida): decisao 'equipar' | 'substituir' | 'ignorar'; relê owned_pokemon no servidor. proximoNpc fica bloqueado enquanto houver golpesPendentes.
- Pendências não resolvidas somem ao finalizar a run; o jogador ainda pode editar golpes em /meus-pokemon/[id].
- game_config.npc_best_move_chance (%): chance de o NPC escolher o golpe de maior dano esperado (calcularDano com fator 0,5); no resto das vezes sorteia. Se a chave não existir, o NPC sempre escolhe o melhor.
- simularTurno(estado, chaveGolpe, chanceMelhor, rng) agora recebe a chance como 3º parâmetro.

## Etapa 8 (captura + loja)
- lib/captura.js: DIFICULDADES, taxasDe(cfg) (catch_rate_*) e chanceCaptura(taxas, dificuldade, valorBola) = min(100, taxa x value). Usado no servidor e no cliente.
- app/actions/captura.js: tentarCaptura(runId, indice, chaveBola). indice = posição em runs.defeated. Ordem: consome bola (CAS na quantidade) -> grava run (CAS em state.versao, +1 a cada tentativa) -> cria owned_pokemon (nível do inimigo, golpesPadrao) + pokedex_entries. Falhas devolvem a bola.
- runs.defeated[i].capturado vira true ao capturar. Pokémon não foge: pode tentar de novo enquanto houver bolas.
- /captura/[runId] só abre com status 'capture' (senão redireciona para /run). finalizarRun (em actions/run.js) continua encerrando a run; sinergia ainda NÃO é aplicada (Etapa 9, usar state.tamanhoTime).
- app/actions/loja.js: comprarItem(chave, quantidade) lê o preço de items no servidor, debita com CAS no saldo e atualiza inventory; devolve o dinheiro se falhar. Limite técnico de 99 por compra. Loja bloqueada com run 'active' ou 'capture'.
- Navbar escuta window event 'pokearena:perfil' (disparado pela Loja) e recarrega o dinheiro sem trocar de rota.

## Ajustes pós-Etapa 8 (troca, impasse, redirects)
- iniciarRun e escolherInicial não chamam mais redirect(): devolvem { ok: true } e o cliente faz router.push (evita o aviso falso de "Falha de conexão" no try/catch).
- lib/batalha.js: simularTurno(estado, chaveGolpe, { chanceMelhor, esforco, rng }) e simularTroca(estado, indice, mesmas opções). Ambas devolvem { estado, derrotados, resultado } ou { erro }.
- Troca (action trocarPokemon, só na fase 'luta'): gasta o turno, o inimigo ataca quem entra. Quando o ativo desmaia, entra o primeiro vivo do time (findIndex hp > 0), sem escolha do jogador.
- Impasse: impasse(a, b) = nenhum golpe de nenhum dos dois causa dano (imunidade total). Nesse caso os dois usam Struggle (golpe vindo de golpeEsforco() em lib/runs.js, exportada; sem ele a regra fica desligada).
- Struggle (chave 'struggle') é sem tipo em calcularDano: sem STAB e sem tabela de tipos.
- A tela mostra aviso amarelo quando há impasse (usa impasse() no cliente).
- Home: botão "Começar a jogar" vai para /run se logado, senão /cadastro. Captura: legenda verde "Já capturado" para espécies já na Pokédex.

## Etapa 9 (sinergia, ginásios, insígnias)
- lib/fimRun.js: prepararFim(supabase, userId, run, estado, venceu) devolve { info, gravar }. Sinergia (só kind 'normal', state.tamanhoTime >= 6, +synergy_per_run até synergy_max, com trava no valor lido) e insígnia (kind 'gym' + vitória). Chamada nos 4 pontos que levam a run a 'capture' (derrota/vitória final em executarTurno, derrota em trocarPokemon, desistirRun); gravar() só depois de salvarRun com sucesso.
- Sinergia vale em qualquer término (inclui desistir logo no início): se virar abuso, exigir state.npcsVencidos > 0 em prepararFim.
- runs.state.fimInfo = [strings] mostradas na tela final. state.rotulo (só treinadores fixos) substitui o título "Chefe final". resumoRun agora traz kind e gym_id.
- Desafio de ginásio = run kind 'gym' (app/actions/ginasios.js iniciarGinasio(gymId, timeId)): sem doce; total_npcs = nº de treinadores; base_level = maior nível + gym_level_offset (líder sem boss_level_bonus); state.treinadores guarda gyms.trainers; o líder conta como chefe nos multiplicadores de XP/dinheiro.
- lib/runs.js: montarLutaTreinador({ jogador, treinador, nivel }); proximoNpc usa state.treinadores quando run.kind === 'gym'. Run de ginásio vai a 'capture' mas pula a captura: botão "Concluir" chama finalizarRun e volta a /ginasios; /captura e tentarCaptura exigem kind 'normal'.
- /ginasios lista só kind 'gym' (ids 1-8). A Elite 4 (id 9) fica para a Etapa 10: reutilizar iniciarGinasio com kind 'elite4', exigir 8 insígnias e aplicar elite4_level_offset/elite4_legendary_bonus.

## Ajustes pós-Etapa 9 (sinergia por time, moveset forte)
- SQL: teams.synergy_points int not null default 0. A sinergia agora é DO TIME; profiles.synergy_points ficou sem uso (o admin "Definir sinergia" grava em todos os times do admin).
- Ganho: só em run 'normal' VENCIDA (chefe derrotado), com state.tamanhoTime >= 6 e o time igual a state.membros ao final (se foi editado durante a run, não ganha). Perder/desistir não dá sinergia. Lógica em lib/fimRun.js (prepararFim).
- Zerar: definirMembros zera teams.synergy_points quando muda o CONJUNTO de Pokémon (reordenar não zera).
- Ginásio exige a sinergia do time escolhido (iniciarGinasio lê teams.synergy_points). Etapa 10: "sinergia máxima" do evento lendário = sinergia do time da run == synergy_max.
- components/BarraSinergia.js usado em /times (cartão), /run (IniciarRun) e /ginasios.
- lib/golpes.js: golpesMaisFortes(golpes, nivel, quantidade = 4) = 4 golpes de dano de maior poder até o nível. Usado em montarTimeNpc e montarLutaTreinador. Jogador continua com golpesPadrao (4 mais recentes) ou os escolhidos. Para TMs: juntar os golpes de TM à lista antes de chamar golpesMaisFortes.

## Ajustes pós-Etapa 9 (2ª rodada: tiers, avisos, sequência de ginásios)
- SQL: pokemon_catalog.rarity agora aceita 'very_common' (restrição recriada). Novas chaves em game_config (grupo "Raridade dos NPCs"): common_unlock_captured/level, rare_unlock_level, super_rare_unlock_level, tier_weight_very_common/common/rare/super_rare. As antigas rare_/super_rare_unlock_captured foram movidas para o mesmo grupo.
- lib/raridade.js: TIERS, pesosDe(cfg), tiersLiberados(cfg, especiesNaPokedex, maiorNivel), sortearEspecies(porTier, pesos, n). very_common é sempre liberado; os demais exigem espécies na Pokédex >= X E maior nível do time >= Y (lido a cada NPC, de jogador[].nivel). Peso relativo por tier entre os liberados que têm Pokémon no catálogo; peso 0 tira o tier. Sem Pokémon nos tiers liberados, usa qualquer não lendário.
- lib/runs.js: raridadesLiberadas/embaralhar removidos; tiersDoJogador + montarTimeNpc({ quantidade, nivel, cfg, liberados }). classificacao.js ganhou LIMITES.muitoComum (320) e o admin do catálogo lista "Muito comum".
- Ginásio N exige sinergia do time E a insígnia do ginásio anterior (menor id abaixo, kind 'gym'); checado em iniciarGinasio e mostrado em PainelGinasios. Etapa 10: Elite 4 exige as 8 insígnias.
- Admin: definirSinergia(valor, timeId = 'todos') agora usa .select('id') e erra se nenhum time foi atualizado.
- EditorTime: aviso de sinergia ao trocar membros (compara com o último salvo, state local `salvos`), confirm ao salvar; definirMembros devolve { ok, zerou }.

## Etapa 10 (Elite 4, evento lendário, jogo zerado)
- lib/elite.js: contarInsignias, idsLendarios (pokemon_catalog rarity 'legendary'), temLendario, nivelElite(maior, cfg, comLendario), eventoLendarioElegivel (todas as insígnias kind 'gym' + sinergia do time >= synergy_max).
- Elite 4 = run kind 'elite4' (gym_id 9) criada por iniciarEliteQuatro(timeId) em actions/ginasios.js (iniciarDesafio compartilhado com os ginásios). Exige todas as insígnias e teams.synergy_points >= gyms.synergy_required. Nível = maior + elite4_level_offset (+ elite4_legendary_bonus se houver lendário do catálogo no time); o Campeão não leva boss_level_bonus.
- proximoNpc usa state.treinadores para qualquer kind != 'normal'. Sem captura. A vitória fica só em runs (kind 'elite4', result 'win'); NÃO grava user_badges (insígnias = só os 8 ginásios).
- Evento lendário: sorteado em iniciarRun (legendary_event_chance %) e gravado em runs.legendary_event; montarLuta({ eventoLendario }) troca o ÚLTIMO Pokémon do chefe por um lendário aleatório do catálogo (state.eventoLendario = true; a tela mostra um aviso). A captura usa catch_rate_legendary pelo catálogo.
- finalizarRun devolve { ok, zerado } (zerado = 151 em pokedex_entries); PainelCaptura e TelaBatalha (encerrar) redirecionam a /jogo-zerado. A página redireciona a /run se faltar espécie e tem botão "Continuar jogando".
- Navbar ganhou o link /elite-quatro. Para testar: admin "Dar insígnias", "Definir sinergia" e legendary_event_chance = 100.

## Ajustes pós-Etapa 10 (sinergia decimal, perda por troca, ordem dos NPCs)
- SQL: teams.synergy_points agora é numeric(6,2) (antes int: synergy_per_run decimal falhava em silêncio). Novas chaves em game_config: synergy_loss_per_swap (2) e struggle_power (10). Código usa ?? 2 / ?? 10 só se a chave faltar.
- Sinergia ao mexer no time: definirMembros conta os Pokémon do time antigo que não estão na nova lista (removidos/trocados) e tira synergy_loss_per_swap de cada, mínimo 0. Só adicionar ou reordenar não custa. Devolve { ok, perdeu, sinergia }; EditorTime recebe a prop perdaPorTroca e avisa antes de salvar.
- fimRun arredonda a sinergia a 2 casas (arredondar) antes de gravar; BarraSinergia formata com toLocaleString.
- golpeEsforco() agora lê struggle_power de getConfig() a cada chamada (só tipo/categoria ficam em cache da PokéAPI).
- montarTimeNpc ordena o time do NPC por dados.total (stats base) crescente: o mais forte entra por último. Vale só para run normal (treinadores fixos de ginásio/Elite 4 seguem a ordem do JSON).
- Dano: já distingue físico (Atk/Def) e especial (Sp.Atk/Sp.Def) pela damage_class do golpe.
- Fluxo: escolherInicial e /iniciar redirecionam para /run; /run (tela de nova run) tem botões "Alterar time" (/times) e "Ver meus Pokémon" (/meus-pokemon).

## Etapa 11 (ranking, histórico, acabamento)
- SQL: view public.ranking_jogadores (sql/ranking.sql) com username, vitorias (runs normal win), vitorias_elite, insignias, especies; ignora a RLS de runs de propósito; grant só para authenticated. Ranking e histórico dependem dela.
- app/ranking/layout.js + components/SubMenuRanking.js (abas). /ranking ordena por searchParams ?ordem=especies|insignias|vitorias (lista branca; os outros critérios desempatam). Só aparece quem tem espécies > 0.
- /ranking/historico: runs do próprio usuário, paginação ?pagina= (POR_PAGINA = 15, constante de UI). Nomes de time/ginásio buscados à parte (sem depender de FK embutida).
- Cada página do ranking chama exigirInicial() (não confiar só no layout).
- Novos: app/not-found.js, app/error.js (client), app/loading.js (genérico; /pokemon/[id] mantém o seu). Home com seção "Como funciona". globals.css com foco visível e reduced-motion.
- README.md final com mapeamento das receitas e a limitação de segurança (escritas de XP/dinheiro sob RLS, sem service_role).
- Todas as etapas (0 a 11) concluídas; sem pendências conhecidas.

## Ajustes finais (voltar do buscador, TMs, efeitos de golpes)
- Buscador linka /pokemon/[id]?de=buscar; components/NavegacaoPokemon.js (Client + Suspense) lê ?de e monta voltar/anterior/próximo. A página segue SSG (não lê searchParams).
- SQL sql/tms.sql: tm_catalog(tm_number, move_key, price) e user_tms(user_id, tm_number). TM = compra única e permanente (não consome); vale para todo Pokémon compatível. Só 24 TMs de DANO do Fire Red (lib/tms.js TM_POR_GOLPE); fora: Focus Punch, Solar Beam, Dig, Hyper Beam (sem efeitos implementados).
- obterPokemonCompleto agora devolve `tms` ([{ tm, chave, ..., nivel: 0 }], machine em firered-leafgreen). golpesDeDano/golpesEquipados aceitam `extras` (golpesDeTmPossuidos + tmsDoJogador). O padrão automático e os NPCs nunca usam TM.
- Loja: app/loja/layout.js + SubMenuLoja (/loja e /loja/tms); comprarTm em actions/loja.js (CAS no saldo, PK evita TM duplicada). Admin: /admin/tms (EditorTms) e salvarPrecosTms.
- Efeitos de golpe (lib/golpes.js golpeDaPokeApi): prioridade (move.priority), acertos {min,max} (meta.min_hits/max_hits, sorteio uniforme) e autodestrui (self-destruct/explosion). Campos opcionais em runs.state (runs antigas usam padrão: prioridade 0, 1 acerto).
- batalha.js: ordem = prioridade > Speed > jogador; autodestruição zera o HP do usuário; os dois lados caindo no último Pokémon = vitória do jogador; NPC só usa autodestruição no sorteio aleatório.
- Não implementado: recuo, drenar HP, status, golpes de 2 turnos/recarga, críticos.

## Efeitos avançados + TMs restantes
- Bug dos golpes por nível: lib/pokemonDetalhe.js e components/AbasPokemon.js foram reescritos por inteiro; montarTms agora tem try/catch (falha nas TMs devolve [] e não afeta os golpes por nível).
- sql/tms_extras.sql + TM_POR_GOLPE: TM01 Focus Punch, TM15 Hyper Beam, TM22 Solar Beam, TM28 Dig. Agora são 28 TMs de dano.
- lib/golpes.js golpeDaPokeApi: drenar/recuo vêm de meta.drain (+ dreno, - recuo, % do HP que o alvo perdeu); carrega/recarga/invulneravel/falhaSeAtingido são listas por nome (a PokéAPI não marca). resumirGolpe e simplificar (runs.js) carregam todos os campos.
- Combatente ganhou campos opcionais carga (chave do golpe), recarga (bool) e invulneravel (bool). Runs antigas funcionam (campos ausentes = falso).
- batalha.js: agir() cuida de 2 turnos (1º turno carrega, 2º ataca sozinho; Fly/Dig deixam o usuário fora de alcance), recarga (Hyper Beam: perde o turno seguinte se acertar), recuo, dreno e Focus Punch (falha se perdeu HP antes de agir; prioridade -3 vem da PokéAPI). Trocar de Pokémon cancela carga/recarga.
- NPC divide o dano esperado por 2 em golpes de 2 turnos ou recarga; Dream Eater funciona como dreno comum (sem status de sono).
- UI: TelaBatalha mostra botão "Continuar" quando o jogador está carregando/recarregando e badges nos combatentes; coluna "Efeito" nas tabelas de golpes.
- Segue sem: status, críticos, precisão/falhas, clima.

## Etapa 12 (acertos animados, HM, Move Tutors, status)
- SQL sql/status_hm_tutores.sql: chaves status_* em game_config (grupo "Status"); HMs em tm_catalog como 101-107 (rotuloTm em lib/golpes.js mostra "HM01"...) + Toxic (TM06); tabelas tutor_catalog(move_key, price, min_species, min_badges, sort_order) e user_tutors.
- Move Tutors: lib/tms.js TUTORES; dados.tms agora mistura TM/HM (tm = número) e tutores (tm null, tutor true). tmsDoJogador devolve Set com números e 'tutor:<golpe>' (chaveTutor); golpesDeTmPossuidos trata os dois, então as actions não mudaram. Loja /loja/tutores (comprarTutor exige espécies na Pokédex e insígnias), admin /admin/tutores (salvarTutores).
- Status: lib/status.js (statusDe(cfg), imunidades por tipo). Combatente ganhou status (sleep|burn|poison|paralysis|freeze), sono e confuso (turnos). Chance do efeito vem de meta.ailment_chance da PokéAPI (golpeDaPokeApi: ailment, ailmentChance, exigeSono). Golpe de status puro = ailmentChance 100.
- golpesDeDano agora inclui golpes de status (usavel()); padrão automático, NPCs (golpesMaisFortes) e montarTimeJogador sem escolhas só usam golpes com poder. Time do jogador só com golpes de status ganha Struggle.
- Batalha: sono/congelamento/paralisia/confusão podem fazer perder a vez; paralisia reduz Speed; queimadura reduz ataque físico; queimadura e veneno tiram % do HP máximo no fim do turno (efeitosFinais); Dream Eater exige alvo dormindo. Trocar limpa confusão; status é zerado entre NPCs (time recriado).
- Animação: simularTurno/simularTroca gravam estado.passos [{ lado, idx, hp, logAte }] e estado.animar (true se houve golpe de vários acertos). TelaBatalha.chamar(acao, { animar: true }) toca os passos (vista) com ATRASO_ACERTO_MS e depois aplica o estado final; proximoNpc zera passos/animar.
- Não implementado: golpes de status sem ailment (Swords Dance, Flash, Counter, Seismic Toss), flinch, NPCs usando golpes de status, precisão e críticos.

## Documentação final
- README.md (raiz): requisitos da disciplina, mapa das receitas 13-21, instalação, configuração do Supabase com a ordem dos 8 scripts de sql/, como jogar, admin, estrutura de pastas e limitação de segurança. Links para docs/ e sql/.
- docs/ contém: HISTORICO_COMMITS.md (14 commits, 0 a 13, com legenda de chats chat 1/chat 2/P1-P7 e tabela "Scripts SQL"), REGISTRO_PROMPTS_IA.md (prompts por chat/etapa, reflexão sobre o uso da IA), banco_schema.md, notas_do_projeto.md, Resumo_receitas_13-21.txt e Projeto_com_roteiro_em_etapas.txt.
- sql/ contém todos os scripts, na ordem de execução: chat1.sql (schema base), p1.sql (npc_best_move_chance), p2.sql (teams.synergy_points, very_common, raridade dos NPCs), p3.sql (numeric(6,2), synergy_loss_per_swap, struggle_power), ranking.sql, tms.sql, tms_extras.sql, status_hm_tutores.sql. Os quatro primeiros foram rodados direto no Supabase e salvos depois; banco_schema.md não mostra triggers nem CHECKs (estão nos scripts).
- Commits 0 a 7 foram deduzidos do código e depois confirmados/completados pelos chats da época (chat 2 e P1); 8 a 13 vêm das notas e dos chats P1 a P6. Ajustes pós-etapa entram no commit da própria etapa; o commit 13 aparece como "Etapa 12" nestas notas.
- Convenção do registro de prompts: não colar chaves nem .env.local; "não registrado" quando não houver como recuperar.

## Ajustes finais 2 (Pokédex por evolução, reset, rede, XP por inimigo, golpes herdados)
- SQL sql/ajustes_finais.sql: game_config.xp_level_gap_exponent (2.5; 0 = todos ganham igual); label de xp_per_enemy_level agora é "por Pokémon inimigo".
- lib/pokedex.js: especiesComAnteriores(id) (cadeia da PokéAPI, só 1-151, cache em memória) e registrarNaPokedex(supabase, userId, ids) registra o Pokémon + antecessores. Usado em tentarCaptura, aplicarRecompensas, escolherEvolucao e liberarPokemon (uma espécie). Admin: sincronizarPokedex() completa a Pokédex pelos Pokémon que o admin já tem.
- resetarProgresso agora também apaga user_tms e user_tutors.
- lib/supabase/fetch.js: fetchComTentativas (2 retentativas só para falhas de conexão; ECONNRESET só em GET/HEAD) usado em lib/supabase/server.js. Causa do "fetch failed" não confirmada (erro veio do insert no Supabase).
- XP por inimigo derrotado: runs.state.xpLuta = [níveis] acumulado durante a luta, aplicado ao fim (vitória, derrota ou desistência) por concluirTurno() em actions/run.js (usada por executarTurno e trocarPokemon; resolve também vitória por autodestruição na troca). xpLuta é zerado em montarLuta/montarLutaTreinador e após aplicar. Runs antigas: xpLuta ausente = [].
- lib/jogoRegras.js xpPorInimigo(nivelInimigo, nivelPokemon, cfg, chefe) = nível_inimigo * xp_per_enemy_level * (chefe? boss_xp_multiplier) * ((2N+10)/(N+Np+10))^xp_level_gap_exponent. Doce soma % no total. Cada membro tem o próprio ganho (aplicarXp recebe o ganho por linha).
- premio: { xp (base), dinheiro, inimigos, derrota, ... }. Na derrota premio.derrota = true e dinheiro 0 (só XP); money_earned só soma ao vencer NPC.
- Golpes herdados: lib/pokemonDetalhe.js herdarGolpes(proprios, evolucao, id) junta em dados.golpes os golpes por nível (Fire Red) de todas as pré-evoluções (idsAnteriores na árvore, só 1-151), marcados com herdadoDe (nome da forma). REGRA: um golpe herdado só entra se o Pokémon NÃO o aprende por conta própria em nenhum nível (ex.: Gengar fica só com o Dream Eater do nível 31 e o Shadow Ball do 45, sem as versões do Gastly); entre herdados fica o de menor nível. Como tudo lê dados.golpes, vale para jogador, NPCs, ginásios, Elite 4, golpesPadrao, golpesMaisFortes e aplicarXp, sem mudar as actions, e o mesmo golpe nunca aparece duas vezes na aba nem como golpe novo na run. Falha na busca devolve só os golpes próprios. AbasPokemon mostra "herdado de X". /pokemon/[id] é SSG: precisa de novo build para aparecer.

## Pendências conhecidas

