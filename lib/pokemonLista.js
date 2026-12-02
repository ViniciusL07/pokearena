import { listarPokemon, TOTAL_POKEMON } from '@/lib/pokemon'
import { TIPOS } from '@/lib/tipos'

const API = 'https://pokeapi.co/api/v2'
const UM_DIA = 60 * 60 * 24

function idDaUrl(url) {
  const partes = url.split('/').filter(Boolean)
  return Number(partes[partes.length - 1])
}

async function buscarJson(url) {
  const resp = await fetch(url, { next: { revalidate: UM_DIA } })
  if (!resp.ok) throw new Error(`Falha ao consultar ${url}`)
  return resp.json()
}

// Retorna [{ id, nome, tipos: ['grass', 'poison'] }] dos 151, em ordem.
export async function listarPokemonComTipos() {
  const [base, ...respostasTipos] = await Promise.all([
    listarPokemon(),
    ...TIPOS.map((t) => buscarJson(`${API}/type/${t.valor}`)),
  ])

  // id -> [{ slot, tipo }]
  const tiposPorId = {}
  respostasTipos.forEach((resposta, indice) => {
    const tipo = TIPOS[indice].valor
    for (const entrada of resposta.pokemon) {
      const id = idDaUrl(entrada.pokemon.url)
      if (id > TOTAL_POKEMON) continue
      if (!tiposPorId[id]) tiposPorId[id] = []
      tiposPorId[id].push({ slot: entrada.slot, tipo })
    }
  })

  return base.map((p) => ({
    id: p.id,
    nome: p.nome,
    tipos: (tiposPorId[p.id] ?? [])
      .sort((a, b) => a.slot - b.slot)
      .map((t) => t.tipo),
  }))
}