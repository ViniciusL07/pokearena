import { buscarCache, emLotes } from '@/lib/classificacao'
import { TOTAL_POKEMON } from '@/lib/pokemon'

const API = 'https://pokeapi.co/api/v2'
const cacheCaminhos = new Map()

function idDaUrl(url) {
  const partes = url.split('/').filter(Boolean)
  return Number(partes[partes.length - 1])
}

// Caminho da raiz da cadeia até o alvo (só espécies 1-151). Null se não achar.
function caminhoAte(no, alvo, trilha) {
  const atual = idDaUrl(no.species.url)
  const nova = atual <= TOTAL_POKEMON ? [...trilha, atual] : trilha
  if (atual === alvo) return nova
  for (const filho of no.evolves_to) {
    const achado = caminhoAte(filho, alvo, nova)
    if (achado) return achado
  }
  return null
}

// [formaBase, ..., id]: o Pokémon e tudo que veio antes dele na evolução.
export async function especiesComAnteriores(id) {
  if (cacheCaminhos.has(id)) return cacheCaminhos.get(id)
  try {
    const especie = await buscarCache(`${API}/pokemon-species/${id}`)
    const cadeia = await buscarCache(especie.evolution_chain.url)
    const caminho = caminhoAte(cadeia.chain, id, []) ?? [id]
    cacheCaminhos.set(id, caminho)
    return caminho
  } catch {
    return [id] // PokéAPI falhou: registra ao menos o próprio Pokémon
  }
}

// Registra na Pokédex os ids e todas as formas anteriores. Retorna { error }.
export async function registrarNaPokedex(supabase, userId, ids) {
  const unicos = [...new Set(ids)]
  const listas = await emLotes(unicos, 20, especiesComAnteriores)
  const todos = [...new Set(listas.flat())]
  if (todos.length === 0) return { error: null }
  return supabase.from('pokedex_entries').upsert(
    todos.map((id) => ({ user_id: userId, pokemon_id: id })),
    { onConflict: 'user_id,pokemon_id', ignoreDuplicates: true }
  )
}