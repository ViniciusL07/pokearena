const API = 'https://pokeapi.co/api/v2'
const UM_DIA = 60 * 60 * 24

export const TOTAL_POKEMON = 151

function idDaUrl(url) {
  const partes = url.split('/').filter(Boolean)
  return Number(partes[partes.length - 1])
}

// "mr-mime" -> "Mr Mime"
export function nomeBonito(nome) {
  return nome
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ')
}

export function urlSprite(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`
}

// Lista dos 151: [{ id, nome }]
export async function listarPokemon() {
  const resp = await fetch(`${API}/pokemon?limit=${TOTAL_POKEMON}`, {
    next: { revalidate: UM_DIA },
  })
  if (!resp.ok) throw new Error('Falha ao consultar a PokéAPI.')
  const json = await resp.json()
  return json.results.map((p) => ({ id: idDaUrl(p.url), nome: p.name }))
}

// Conjunto de ids (1 a 151) de um tipo.
export async function idsDoTipo(tipo) {
  const resp = await fetch(`${API}/type/${tipo}`, { next: { revalidate: UM_DIA } })
  if (!resp.ok) throw new Error('Falha ao consultar o tipo na PokéAPI.')
  const json = await resp.json()
  const ids = json.pokemon
    .map((p) => idDaUrl(p.pokemon.url))
    .filter((id) => id <= TOTAL_POKEMON)
  return new Set(ids)
}