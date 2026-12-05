import { buscarCache, emLotes } from '@/lib/classificacao'
import { golpeDaPokeApi } from '@/lib/golpes'

const API = 'https://pokeapi.co/api/v2'

// TMs de golpes de DANO do Fire Red. Ficaram de fora Focus Punch, Solar Beam, Dig e
// Hyper Beam (dependem de efeitos que o jogo ainda não tem). Os preços ficam em tm_catalog.
export const TM_POR_GOLPE = {
  'dragon-claw': 2,
  'water-pulse': 3,
  'bullet-seed': 9,
  'ice-beam': 13,
  blizzard: 14,
  'giga-drain': 19,
  'iron-tail': 23,
  thunderbolt: 24,
  thunder: 25,
  earthquake: 26,
  psychic: 29,
  'shadow-ball': 30,
  'brick-break': 31,
  'shock-wave': 34,
  flamethrower: 35,
  'sludge-bomb': 36,
  'fire-blast': 38,
  'rock-tomb': 39,
  'aerial-ace': 40,
  facade: 42,
  'secret-power': 43,
  thief: 46,
  'steel-wing': 47,
  overheat: 50,
  'focus-punch': 1,
  'hyper-beam': 15,
  'solar-beam': 22,
  dig: 28,
}

// Conjunto com os números das TMs que o jogador comprou. Se a tabela não existir, vazio.
export async function tmsDoJogador(supabase, userId) {
  const { data, error } = await supabase
    .from('user_tms')
    .select('tm_number')
    .eq('user_id', userId)
  if (error) return new Set()
  return new Set((data ?? []).map((t) => Number(t.tm_number)))
}

// tms: dados.tms de obterPokemonCompleto(); devolve só as que o jogador possui.
export function golpesDeTmPossuidos(tms, possuidos) {
  return (tms ?? []).filter((g) => possuidos.has(g.tm))
}

// { 'ice-beam': { nome, tipo, poder, categoria, prioridade, acertos, autodestrui }, ... }
export async function detalhesDosGolpesTm(chaves) {
  const lista = await emLotes(chaves, 10, async (chave) => {
    const dados = await buscarCache(`${API}/move/${chave}`)
    return golpeDaPokeApi(chave, dados)
  })
  return Object.fromEntries(lista.map((g) => [g.chave, g]))
}