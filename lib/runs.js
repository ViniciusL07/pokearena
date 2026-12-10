import { getConfig, getItensPorChave } from '@/lib/config'
import { buscarCache } from '@/lib/classificacao'
import { calcularStats } from '@/lib/batalha'
import { proximasEvolucoes } from '@/lib/evolucao'
import { golpesDeDano, golpesEquipados, golpesMaisFortes, resumirGolpe } from '@/lib/golpes'
import { xpParaProximoNivel, xpPorInimigo } from '@/lib/jogoRegras'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'
import { pesosDe, sortearEspecies, tiersLiberados } from '@/lib/raridade'
import { idsLendarios } from '@/lib/elite'
import { golpesDeTmPossuidos, tmsDoJogador } from '@/lib/tms'
import { registrarNaPokedex } from '@/lib/pokedex'

const API = 'https://pokeapi.co/api/v2'
const MAX_TIME = 6

export function limitar(valor, min, max) {
  return Math.min(max, Math.max(min, valor))
}

// Dados da run que a tela precisa (sem o state inteiro).
export function resumoRun(run) {
  return {
    id: run.id,
    status: run.status,
    kind: run.kind,
    gym_id: run.gym_id,
    result: run.result,
    npc_index: run.npc_index,
    total_npcs: run.total_npcs,
    xp_earned: run.xp_earned,
    money_earned: run.money_earned,
    candy_key: run.candy_key,
    derrotados: (run.defeated ?? []).length,
  }
}

// Golpe usado por quem não tem nenhum golpe de dano. Tipo/categoria vêm da PokéAPI;
// o poder vem de game_config.struggle_power (ajustável no admin).
let cacheEsforco = null
export async function golpeEsforco() {
  if (!cacheEsforco) {
    const m = await buscarCache(`${API}/move/struggle`)
    cacheEsforco = {
      tipo: m.type?.name ?? 'normal',
      categoria: m.damage_class?.name ?? 'physical',
    }
  }
  const cfg = await getConfig()
  return {
    chave: 'struggle',
    nome: 'Struggle',
    tipo: cacheEsforco.tipo,
    poder: Math.max(1, Number(cfg.struggle_power ?? 10)),
    categoria: cacheEsforco.categoria,
  }
}

function simplificar(g) {
  return resumirGolpe(g)
}

function criarCombatente(dados, nivel, golpes, ownedId = null, apelido = null) {
  const s = calcularStats(dados.stats, nivel)
  return {
    ownedId,
    pokemonId: dados.id,
    nome: apelido || dados.nome,
    nivel,
    tipos: dados.tipos,
    hpMax: s.hp,
    hp: s.hp,
    atk: s.atk,
    def: s.def,
    spa: s.spa,
    spd: s.spd,
    spe: s.spe,
    golpes: golpes.map(simplificar),
  }
}


// Time do jogador (na ordem de ids), com HP cheio e stats do nível atual.
export async function montarTimeJogador(supabase, userId, ids) {
  const { data: linhas, error } = await supabase
    .from('owned_pokemon')
    .select('id, pokemon_id, nickname, level, moves')
    .eq('user_id', userId)
    .in('id', ids)
  if (error) throw new Error(`Erro ao ler seus Pokémon: ${error.message}`)

  const porId = new Map((linhas ?? []).map((l) => [String(l.id), l]))
  const esforco = await golpeEsforco()
  const possuidos = await tmsDoJogador(supabase, userId)

  return Promise.all(
    ids.map(async (id) => {
      const l = porId.get(String(id))
      if (!l) throw new Error('Um Pokémon do time não foi encontrado.')
      const dados = await obterPokemonCompleto(l.pokemon_id)
      if (!dados) throw new Error('Não foi possível consultar a PokéAPI. Tente de novo.')

      const extras = golpesDeTmPossuidos(dados.tms, possuidos)
      const disponiveis = golpesDeDano(dados.golpes, l.level, extras)
      let escolhidos = (l.moves ?? [])
        .map((chave) => disponiveis.find((g) => g.chave === chave))
        .filter(Boolean)
      if (escolhidos.length === 0) {
        escolhidos = golpesDeDano(dados.golpes, l.level)
          .filter((g) => g.poder != null)
          .slice(-4)
      }
      // Sem nenhum golpe de dano (ex.: só golpes de status), entra o Struggle para não travar a luta.
      if (!escolhidos.some((g) => g.poder != null)) escolhidos = [...escolhidos, esforco]

      return criarCombatente(dados, l.level, escolhidos, l.id, l.nickname)
    })
  )
}

// Tiers de NPC liberados: espécies na Pokédex E maior nível do time (ver lib/raridade.js).
async function tiersDoJogador(supabase, userId, cfg, maiorNivel) {
  const { count } = await supabase
    .from('pokedex_entries')
    .select('pokemon_id', { count: 'exact', head: true })
    .eq('user_id', userId)
  return tiersLiberados(cfg, count ?? 0, maiorNivel)
}

async function montarTimeNpc(supabase, { quantidade, nivel, cfg, liberados }) {
  let { data, error } = await supabase
    .from('pokemon_catalog')
    .select('pokemon_id, rarity')
    .in('rarity', liberados)
  if (error) throw new Error(`Erro ao ler o catálogo: ${error.message}`)

  // Segurança: tiers liberados sem nenhum Pokémon no catálogo. Usa qualquer não lendário.
  if (!data?.length) {
    const reserva = await supabase
      .from('pokemon_catalog')
      .select('pokemon_id, rarity')
      .neq('rarity', 'legendary')
    if (reserva.error) throw new Error(`Erro ao ler o catálogo: ${reserva.error.message}`)
    data = reserva.data
  }

  const porTier = {}
  for (const l of data ?? []) (porTier[l.rarity] ??= []).push(l.pokemon_id)

  const sorteados = sortearEspecies(porTier, pesosDe(cfg), quantidade)
  if (sorteados.length === 0) throw new Error('O catálogo de Pokémon está vazio.')

  const esforco = await golpeEsforco()
  const lista = await Promise.all(
    sorteados.map(async (id) => {
      const dados = await obterPokemonCompleto(id)
      if (!dados) throw new Error('Não foi possível consultar a PokéAPI. Tente de novo.')
      const golpes = golpesMaisFortes(dados.golpes, nivel)
      return {
        total: dados.total,
        combatente: criarCombatente(dados, nivel, golpes.length > 0 ? golpes : [esforco]),
      }
    })
  )
  // Mais fracos primeiro, mais fortes por último (soma dos stats base).
  return lista.sort((a, b) => a.total - b.total).map((x) => x.combatente)
}

// Monta a parte "luta" do estado para o NPC de índice indiceNpc (0 = primeiro).
// eventoLendario: se true e for o chefe, o último Pokémon dele vira um lendário do catálogo.
export async function montarLuta({
  supabase,
  userId,
  jogador,
  indiceNpc,
  totalNpcs,
  nivelBase,
  cfg,
  eventoLendario = false,
}) {
  const chefe = indiceNpc >= totalNpcs - 1
  const nivel = limitar(nivelBase + (chefe ? cfg.boss_level_bonus : 0), 1, cfg.max_level)
  const tamanho = limitar(Math.round(jogador.length + cfg.npc_team_size_offset), 1, MAX_TIME)
  const maiorNivel = Math.max(...jogador.map((p) => p.nivel))
  const liberados = await tiersDoJogador(supabase, userId, cfg, maiorNivel)
  const inimigo = await montarTimeNpc(supabase, { quantidade: tamanho, nivel, cfg, liberados })
  const npcNome = chefe ? 'Chefe' : `Treinador ${indiceNpc + 1}`

  let lendario = false
  if (chefe && eventoLendario) {
    const lendarios = await idsLendarios(supabase)
    if (lendarios.length > 0) {
      const id = lendarios[Math.floor(Math.random() * lendarios.length)]
      const dados = await obterPokemonCompleto(id)
      if (dados) {
        const golpes = golpesMaisFortes(dados.golpes, nivel)
        const esforco = await golpeEsforco()
        inimigo[inimigo.length - 1] = criarCombatente(
          dados,
          nivel,
          golpes.length > 0 ? golpes : [esforco]
        )
        lendario = true
      }
    }
  }

  return {
    fase: 'luta',
    turno: 0,
    xpLuta: [],
    jogador,
    ativoJ: 0,
    inimigo,
    ativoI: 0,
    npcNome,
    npcNivel: nivel,
    chefe,
    eventoLendario: lendario,
    log: [
      `${npcNome} quer batalhar!`,
      ...(lendario ? ['O chefe trouxe um Pokémon lendário!'] : []),
      `Vai, ${jogador[0].nome}!`,
    ],
  }
}

// Luta contra um treinador fixo (ginásio/Elite 4): o time vem de gyms.trainers.
export async function montarLutaTreinador({ jogador, treinador, nivel }) {
  const esforco = await golpeEsforco()
  const inimigo = await Promise.all(
    treinador.pokemon.map(async (id) => {
      const dados = await obterPokemonCompleto(id)
      if (!dados) throw new Error('Não foi possível consultar a PokéAPI. Tente de novo.')
      const golpes = golpesMaisFortes(dados.golpes, nivel)
      return criarCombatente(dados, nivel, golpes.length > 0 ? golpes : [esforco])
    })
  )
  const lider = treinador.role === 'leader'
  const rotulo = lider ? `${treinador.name} (líder)` : treinador.name

  return {
    fase: 'luta',
    turno: 0,
    xpLuta: [],
    jogador,
    ativoJ: 0,
    inimigo,
    ativoI: 0,
    npcNome: treinador.name,
    npcNivel: nivel,
    chefe: lider,
    rotulo,
    log: [`${rotulo} quer batalhar!`, `Vai, ${jogador[0].nome}!`],
  }
}

// Aplica o XP a um Pokémon: sobe de nível, evolui (ou deixa a escolha pendente)
// e lista os golpes novos que ele pode aprender.
async function aplicarXp(linha, ganho, cfg, possuidos = new Set()) {
  let dados = await obterPokemonCompleto(linha.pokemon_id)
  if (!dados) throw new Error('Não foi possível consultar a PokéAPI.')

  const nome = linha.nickname || dados.nome
  const eventos = []
  let nivel = linha.level
  let xp = linha.xp + ganho
  const nivelAntes = nivel
  // Golpes equipados antes de subir (vazio = padrão automático, sem pendência).
  const atuais = golpesEquipados(
    dados.golpes,
    nivelAntes,
    linha.moves,
    golpesDeTmPossuidos(dados.tms, possuidos)
  )

  while (nivel < cfg.max_level) {
    const necessario = xpParaProximoNivel(nivel, cfg)
    if (xp < necessario) break
    xp -= necessario
    nivel += 1
  }
  if (nivel >= cfg.max_level) xp = 0
  if (nivel > nivelAntes) eventos.push(`${nome} subiu para o nível ${nivel}!`)

  const novasEspecies = []
  let pendente = null
  for (let i = 0; i < 5; i++) {
    const proximas = proximasEvolucoes(
      dados.evolucao,
      dados.id,
      cfg.evolution_fallback_level
    ).filter((e) => e.nivel <= nivel)

    if (proximas.length === 0) break
    if (proximas.length > 1) {
      pendente = {
        ownedId: linha.id,
        nome,
        opcoes: proximas.map((e) => ({ id: e.id, nome: e.nome })),
      }
      break
    }
    const novo = await obterPokemonCompleto(proximas[0].id)
    if (!novo) break
    eventos.push(`${nome} evoluiu para ${novo.nome}!`)
    dados = novo
    novasEspecies.push(novo.id)
  }

  let habilidade = linha.ability
  if (dados.id !== linha.pokemon_id && !dados.habilidades.some((h) => h.nome === habilidade)) {
    habilidade = (dados.habilidades.find((h) => !h.oculta) ?? dados.habilidades[0])?.nome ?? null
  }

  // Golpes de dano aprendidos neste ganho de nível (da espécie final) que ele ainda não tem.
  const golpesPendentes = []
  if (nivel > nivelAntes && atuais.length > 0) {
    const equipados = new Set(atuais.map((g) => g.chave))
    const nomeAtual = linha.nickname || dados.nome
    for (const g of golpesDeDano(dados.golpes, nivel)) {
      if (g.nivel > nivelAntes && !equipados.has(g.chave)) {
        golpesPendentes.push({
          ownedId: linha.id,
          nome: nomeAtual,
          golpe: resumirGolpe(g),
          atuais: atuais.map(resumirGolpe),
        })
      }
    }
  }

  return {
    id: linha.id,
    campos: { level: nivel, xp, pokemon_id: dados.id, ability: habilidade },
    eventos,
    pendente,
    golpesPendentes,
    novasEspecies,
  }
}

// Calcula (sem gravar) XP, dinheiro, níveis e evoluções com os inimigos derrotados na luta
// (estado.xpLuta = níveis). comDinheiro = false na derrota/desistência (só XP).
export async function calcularRecompensas({ supabase, userId, run, estado, cfg, comDinheiro = true }) {
  const chefe = Boolean(estado.chefe)
  const nivelNpc = estado.npcNivel
  const niveisInimigos = estado.xpLuta ?? []

  let bonusDoce = 0
  if (run.candy_key) {
    const itens = await getItensPorChave()
    bonusDoce = Number(itens[run.candy_key]?.value ?? 0)
  }
  const fatorDoce = 1 + bonusDoce / 100

  // XP "base" mostrado na tela: como se o Pokémon tivesse o mesmo nível do inimigo.
  const xp = Math.max(
    0,
    Math.floor(
      niveisInimigos.reduce((soma, n) => soma + xpPorInimigo(n, n, cfg, chefe), 0) * fatorDoce
    )
  )
  const dinheiro = comDinheiro
    ? Math.max(
        0,
        Math.floor(nivelNpc * cfg.money_per_npc_level * (chefe ? cfg.boss_money_multiplier : 1))
      )
    : 0

  const { data: linhas, error } = await supabase
    .from('owned_pokemon')
    .select('id, pokemon_id, nickname, level, xp, ability, moves')
    .eq('user_id', userId)
    .in('id', estado.membros)
  if (error) throw new Error(`Erro ao ler seus Pokémon: ${error.message}`)

  const possuidos = await tmsDoJogador(supabase, userId)
  const resultados = await Promise.all(
    (linhas ?? []).map((l) => {
      const soma = niveisInimigos.reduce(
        (s, n) => s + xpPorInimigo(n, l.level, cfg, chefe),
        0
      )
      return aplicarXp(l, Math.max(0, Math.floor(soma * fatorDoce)), cfg, possuidos)
    })
  )

  return {
    premio: {
      xp,
      dinheiro,
      nivelNpc,
      chefe,
      bonusDoce,
      inimigos: niveisInimigos.length,
      derrota: !comDinheiro,
      eventos: resultados.flatMap((r) => r.eventos),
    },
    pendentes: resultados.map((r) => r.pendente).filter(Boolean),
    golpesPendentes: resultados.flatMap((r) => r.golpesPendentes),
    atualizacoes: resultados.map((r) => ({ id: r.id, campos: r.campos })),
    novasEspecies: [...new Set(resultados.flatMap((r) => r.novasEspecies))],
    dinheiro,
  }
}

// Grava no banco o que calcularRecompensas decidiu.
export async function aplicarRecompensas(supabase, userId, calc) {
  const resultados = await Promise.all(
    calc.atualizacoes.map((a) =>
      supabase.from('owned_pokemon').update(a.campos).eq('id', a.id).eq('user_id', userId)
    )
  )
  const falha = resultados.find((r) => r.error)
  if (falha) return { erro: falha.error.message }

  if (calc.novasEspecies.length > 0) {
    const { error } = await registrarNaPokedex(supabase, userId, calc.novasEspecies)
    if (error) return { erro: error.message }
  }

  if (calc.dinheiro > 0) {
    const { data: perfil } = await supabase
      .from('profiles')
      .select('money')
      .eq('id', userId)
      .single()
    if (perfil) {
      const { error } = await supabase
        .from('profiles')
        .update({ money: Math.min(2_000_000_000, perfil.money + calc.dinheiro) })
        .eq('id', userId)
      if (error) return { erro: error.message }
    }
  }
  return {}
}