import { TOTAL_POKEMON } from '@/lib/pokemon'

const API = 'https://pokeapi.co/api/v2'

// Limites da classificação automática (ajuste à vontade).
// pontuação = soma dos stats base + bonusPorEstagio x (estágio - 1)
const LIMITES = {
  raro: 400,
  muitoComum: 320,
  superRaro: 520,
  medio: 340,
  dificil: 450,
  bonusPorEstagio: 20,
}

export async function buscarCache(url) {
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      const resp = await fetch(url, { cache: 'force-cache' })
      if (resp.ok) return await resp.json()
    } catch {
      // tenta de novo
    }
    await new Promise((r) => setTimeout(r, 500 * tentativa))
  }
  throw new Error(`Falha ao consultar ${url}`)
}

// Executa fn para cada item, em lotes, para não sobrecarregar a PokéAPI.
export async function emLotes(itens, tamanho, fn) {
  const saida = []
  for (let i = 0; i < itens.length; i += tamanho) {
    const lote = await Promise.all(itens.slice(i, i + tamanho).map(fn))
    saida.push(...lote)
  }
  return saida
}

function idDaUrl(url) {
  const partes = url.split('/').filter(Boolean)
  return Number(partes[partes.length - 1])
}

// Estágio de cada espécie 1-151 na cadeia (1 = base). Espécies fora dos 151 não contam.
function mapearEstagios(no, profundidade, mapa) {
  const id = idDaUrl(no.species.url)
  const dentro = id <= TOTAL_POKEMON
  if (dentro) mapa[id] = profundidade
  for (const filho of no.evolves_to) {
    mapearEstagios(filho, dentro ? profundidade + 1 : profundidade, mapa)
  }
}

// Retorna [{ id, rarity, difficulty }] dos 151.
export async function calcularClassificacao(idsLendarios = []) {
  const lendarios = new Set(idsLendarios)
  const ids = Array.from({ length: TOTAL_POKEMON }, (_, i) => i + 1)

  const dados = await emLotes(ids, 20, async (id) => {
    const [pokemon, especie] = await Promise.all([
      buscarCache(`${API}/pokemon/${id}`),
      buscarCache(`${API}/pokemon-species/${id}`),
    ])
    return {
      id,
      total: pokemon.stats.reduce((soma, s) => soma + s.base_stat, 0),
      cadeia: especie.evolution_chain.url,
    }
  })

  const urlsCadeias = [...new Set(dados.map((d) => d.cadeia))]
  const cadeias = await emLotes(urlsCadeias, 20, (url) => buscarCache(url))
  const estagios = {}
  cadeias.forEach((c) => mapearEstagios(c.chain, 1, estagios))

  return dados.map((d) => {
    if (lendarios.has(d.id)) {
      return { id: d.id, rarity: 'legendary', difficulty: 'legendary' }
    }
    const estagio = estagios[d.id] ?? 1
    const pontos = d.total + LIMITES.bonusPorEstagio * (estagio - 1)

    const rarity =
      pontos >= LIMITES.superRaro
        ? 'super_rare'
        : pontos >= LIMITES.raro
          ? 'rare'
          : pontos >= LIMITES.muitoComum
            ? 'common'
            : 'very_common'
    const difficulty =
      pontos >= LIMITES.dificil ? 'hard' : pontos >= LIMITES.medio ? 'medium' : 'easy'

    return { id: d.id, rarity, difficulty }
  })
}