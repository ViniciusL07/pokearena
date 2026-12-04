import { getItensPorChave } from '@/lib/config'
import { buscarCache } from '@/lib/classificacao'
import { calcularStats } from '@/lib/batalha'
import { proximasEvolucoes } from '@/lib/evolucao'
import { golpesDeDano, golpesEquipados, resumirGolpe } from '@/lib/golpes'
import { xpParaProximoNivel } from '@/lib/jogoRegras'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'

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
    result: run.result,
    npc_index: run.npc_index,
    total_npcs: run.total_npcs,
    xp_earned: run.xp_earned,
    money_earned: run.money_earned,
    candy_key: run.candy_key,
    derrotados: (run.defeated ?? []).length,
  }
}

// Golpe usado por quem não tem nenhum golpe de dano (dados da PokéAPI).
let cacheEsforco = null
export async function golpeEsforco() {
  if (!cacheEsforco) {
    const m = await buscarCache(`${API}/move/struggle`)
    cacheEsforco = {
      chave: 'struggle',
      nome: 'Struggle',
      tipo: m.type?.name ?? 'normal',
      poder: Math.max(1, m.power ?? 1),
      categoria: m.damage_class?.name ?? 'physical',
    }
  }
  return cacheEsforco
}

function simplificar(g) {
  return { chave: g.chave, nome: g.nome, tipo: g.tipo, poder: g.poder, categoria: g.categoria }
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

function embaralhar(lista) {
  const c = [...lista]
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[c[i], c[j]] = [c[j], c[i]]
  }
  return c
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

  return Promise.all(
    ids.map(async (id) => {
      const l = porId.get(String(id))
      if (!l) throw new Error('Um Pokémon do time não foi encontrado.')
      const dados = await obterPokemonCompleto(l.pokemon_id)
      if (!dados) throw new Error('Não foi possível consultar a PokéAPI. Tente de novo.')

      const disponiveis = golpesDeDano(dados.golpes, l.level)
      let escolhidos = (l.moves ?? [])
        .map((chave) => disponiveis.find((g) => g.chave === chave))
        .filter(Boolean)
      if (escolhidos.length === 0) escolhidos = disponiveis.slice(-4)
      if (escolhidos.length === 0) escolhidos = [esforco]

      return criarCombatente(dados, l.level, escolhidos, l.id, l.nickname)
    })
  )
}

// Raridades liberadas conforme a quantidade de espécies na Pokédex.
async function raridadesLiberadas(supabase, userId, cfg) {
  const { count } = await supabase
    .from('pokedex_entries')
    .select('pokemon_id', { count: 'exact', head: true })
    .eq('user_id', userId)
  const total = count ?? 0
  const lista = ['common']
  if (total >= cfg.rare_unlock_captured) lista.push('rare')
  if (total >= cfg.super_rare_unlock_captured) lista.push('super_rare')
  return lista
}

async function montarTimeNpc(supabase, { quantidade, nivel, raridades }) {
  const { data, error } = await supabase
    .from('pokemon_catalog')
    .select('pokemon_id')
    .in('rarity', raridades)
  if (error) throw new Error(`Erro ao ler o catálogo: ${error.message}`)

  const pool = (data ?? []).map((l) => l.pokemon_id)
  if (pool.length === 0) throw new Error('O catálogo de Pokémon está vazio.')

  const sorteados = embaralhar(pool).slice(0, quantidade)
  while (sorteados.length < quantidade) {
    sorteados.push(pool[Math.floor(Math.random() * pool.length)])
  }

  const esforco = await golpeEsforco()
  return Promise.all(
    sorteados.map(async (id) => {
      const dados = await obterPokemonCompleto(id)
      if (!dados) throw new Error('Não foi possível consultar a PokéAPI. Tente de novo.')
      const golpes = golpesDeDano(dados.golpes, nivel)
      return criarCombatente(dados, nivel, golpes.length > 0 ? golpes : [esforco])
    })
  )
}

// Monta a parte "luta" do estado para o NPC de índice indiceNpc (0 = primeiro).
export async function montarLuta({ supabase, userId, jogador, indiceNpc, totalNpcs, nivelBase, cfg }) {
  const chefe = indiceNpc >= totalNpcs - 1
  const nivel = limitar(nivelBase + (chefe ? cfg.boss_level_bonus : 0), 1, cfg.max_level)
  const tamanho = limitar(Math.round(jogador.length + cfg.npc_team_size_offset), 1, MAX_TIME)
  const raridades = await raridadesLiberadas(supabase, userId, cfg)
  const inimigo = await montarTimeNpc(supabase, { quantidade: tamanho, nivel, raridades })
  const npcNome = chefe ? 'Chefe' : `Treinador ${indiceNpc + 1}`

  return {
    fase: 'luta',
    turno: 0,
    jogador,
    ativoJ: 0,
    inimigo,
    ativoI: 0,
    npcNome,
    npcNivel: nivel,
    chefe,
    log: [`${npcNome} quer batalhar!`, `Vai, ${jogador[0].nome}!`],
  }
}

// Aplica o XP a um Pokémon: sobe de nível, evolui (ou deixa a escolha pendente)
// e lista os golpes novos que ele pode aprender.
async function aplicarXp(linha, ganho, cfg) {
  let dados = await obterPokemonCompleto(linha.pokemon_id)
  if (!dados) throw new Error('Não foi possível consultar a PokéAPI.')

  const nome = linha.nickname || dados.nome
  const eventos = []
  let nivel = linha.level
  let xp = linha.xp + ganho
  const nivelAntes = nivel
  // Golpes equipados antes de subir (vazio = padrão automático, sem pendência).
  const atuais = golpesEquipados(dados.golpes, nivelAntes, linha.moves)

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

// Calcula (sem gravar) XP, dinheiro, níveis e evoluções após vencer um NPC.
export async function calcularRecompensas({ supabase, userId, run, estado, cfg }) {
  const chefe = Boolean(estado.chefe)
  const nivelNpc = estado.npcNivel

  let bonusDoce = 0
  if (run.candy_key) {
    const itens = await getItensPorChave()
    bonusDoce = Number(itens[run.candy_key]?.value ?? 0)
  }

  const xpBase = nivelNpc * cfg.xp_per_enemy_level * (chefe ? cfg.boss_xp_multiplier : 1)
  const xp = Math.max(0, Math.floor(xpBase * (1 + bonusDoce / 100)))
  const dinheiro = Math.max(
    0,
    Math.floor(nivelNpc * cfg.money_per_npc_level * (chefe ? cfg.boss_money_multiplier : 1))
  )

  const { data: linhas, error } = await supabase
    .from('owned_pokemon')
    .select('id, pokemon_id, nickname, level, xp, ability, moves')
    .eq('user_id', userId)
    .in('id', estado.membros)
  if (error) throw new Error(`Erro ao ler seus Pokémon: ${error.message}`)

  const resultados = await Promise.all((linhas ?? []).map((l) => aplicarXp(l, xp, cfg)))

  return {
    premio: {
      xp,
      dinheiro,
      nivelNpc,
      chefe,
      bonusDoce,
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
    const { error } = await supabase.from('pokedex_entries').upsert(
      calc.novasEspecies.map((id) => ({ user_id: userId, pokemon_id: id })),
      { onConflict: 'user_id,pokemon_id', ignoreDuplicates: true }
    )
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