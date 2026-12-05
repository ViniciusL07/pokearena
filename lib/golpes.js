import { nomeBonito } from '@/lib/pokemon'

// A PokéAPI não marca estes efeitos de forma simples; as listas são por nome do golpe
// (não são números de balanceamento).
export const AUTODESTRUICAO = new Set(['self-destruct', 'explosion'])
export const RECARGA = new Set(['hyper-beam', 'giga-impact'])
export const DOIS_TURNOS = new Set(['solar-beam', 'razor-wind', 'sky-attack', 'skull-bash', 'fly', 'dig'])
export const INVULNERAVEL = new Set(['fly', 'dig'])
export const FALHA_SE_ATINGIDO = new Set(['focus-punch'])

// Converte a resposta de /move/{chave} da PokéAPI no formato usado pelo jogo.
export function golpeDaPokeApi(chave, dados) {
  const meta = dados?.meta
  const drain = Number(meta?.drain ?? 0)
  return {
    chave,
    nome: nomeBonito(chave),
    tipo: dados?.type?.name ?? 'normal',
    poder: dados?.power ?? null,
    categoria: dados?.damage_class?.name ?? 'status',
    prioridade: dados?.priority ?? 0,
    acertos: meta?.min_hits
      ? { min: meta.min_hits, max: meta.max_hits ?? meta.min_hits }
      : null,
    autodestrui: AUTODESTRUICAO.has(chave),
    drenar: drain > 0 ? drain : 0, // % do dano causado que volta como HP
    recuo: drain < 0 ? -drain : 0, // % do dano causado que o usuário sofre
    carrega: DOIS_TURNOS.has(chave),
    recarga: RECARGA.has(chave),
    invulneravel: INVULNERAVEL.has(chave),
    falhaSeAtingido: FALHA_SE_ATINGIDO.has(chave),
  }
}

// Texto curto dos efeitos (vazio se for um golpe comum).
export function efeitosDoGolpe(g) {
  const partes = []
  if (g.acertos) {
    partes.push(
      g.acertos.min === g.acertos.max
        ? `${g.acertos.min} acertos`
        : `${g.acertos.min} a ${g.acertos.max} acertos`
    )
  }
  const prio = Number(g.prioridade ?? 0)
  if (prio !== 0) partes.push(`prioridade ${prio > 0 ? '+' : ''}${prio}`)
  if (g.autodestrui) partes.push('autodestruição')
  if (g.recuo > 0) partes.push(`recuo ${g.recuo}%`)
  if (g.drenar > 0) partes.push(`drena ${g.drenar}%`)
  if (g.carrega) partes.push(g.invulneravel ? '2 turnos (fica fora de alcance)' : '2 turnos')
  if (g.recarga) partes.push('recarga')
  if (g.falhaSeAtingido) partes.push('falha se for atingido')
  return partes.join(' · ')
}

// golpes: lista de obterPokemonCompleto(), já ordenada por nível.
// extras: golpes de TM do jogador (nivel 0), sempre depois dos golpes por nível.
export function golpesDeDano(golpes, nivel, extras = []) {
  const vistos = new Set()
  const resultado = []
  for (const g of [...golpes, ...extras]) {
    if (g.poder == null || g.nivel > nivel || vistos.has(g.chave)) continue
    vistos.add(g.chave)
    resultado.push(g)
  }
  return resultado
}

// Padrão: os 4 golpes de dano mais recentes por nível (TMs nunca entram no padrão).
export function golpesPadrao(golpes, nivel) {
  return golpesDeDano(golpes, nivel)
    .slice(-4)
    .map((g) => g.chave)
}

// Golpes de dano que o Pokémon tem equipados (só os válidos). Vazio = usa o padrão automático.
export function golpesEquipados(golpes, nivel, moves, extras = []) {
  const disponiveis = golpesDeDano(golpes, nivel, extras)
  return (moves ?? []).map((c) => disponiveis.find((g) => g.chave === c)).filter(Boolean)
}

export function resumirGolpe(g) {
  return {
    chave: g.chave,
    nome: g.nome,
    tipo: g.tipo,
    poder: g.poder,
    categoria: g.categoria,
    nivel: g.nivel,
    prioridade: g.prioridade ?? 0,
    acertos: g.acertos ?? null,
    autodestrui: Boolean(g.autodestrui),
    drenar: g.drenar ?? 0,
    recuo: g.recuo ?? 0,
    carrega: Boolean(g.carrega),
    recarga: Boolean(g.recarga),
    invulneravel: Boolean(g.invulneravel),
    falhaSeAtingido: Boolean(g.falhaSeAtingido),
  }
}

// Os "quantidade" golpes de dano de maior poder aprendidos até o nível (empate: o mais novo).
export function golpesMaisFortes(golpes, nivel, quantidade = 4) {
  return golpesDeDano(golpes, nivel)
    .sort((a, b) => b.poder - a.poder || b.nivel - a.nivel)
    .slice(0, quantidade)
}