import { buscarCache, emLotes } from '@/lib/classificacao'
import { chaveTutor, golpeDaPokeApi } from '@/lib/golpes'

const API = 'https://pokeapi.co/api/v2'

// TMs/HMs do Fire Red que o jogo aceita (dano + Toxic). HM01-07 = 101-107 (HM05 Flash fica de fora).
// Os preços ficam em tm_catalog.
export const TM_POR_GOLPE = {
  'dragon-claw': 2,
  'water-pulse': 3,
  toxic: 6,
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
  cut: 101,
  fly: 102,
  surf: 103,
  strength: 104,
  'rock-smash': 106,
  waterfall: 107,
}

// Golpes de Move Tutor aceitos (Fire Red). Preço e requisitos ficam em tutor_catalog.
// Ficaram de fora Counter, Seismic Toss, Substitute etc. (efeitos não implementados).
export const TUTORES = new Set([
  'mega-punch',
  'mega-kick',
  'body-slam',
  'thunder-wave',
  'dream-eater',
  'double-edge',
  'rock-slide',
  'explosion',
  'frenzy-plant',
  'blast-burn',
  'hydro-cannon',
])

// Conjunto das posses do jogador: números das TMs/HMs e 'tutor:<golpe>' dos tutores.
export async function tmsDoJogador(supabase, userId) {
  const conjunto = new Set()
  const { data, error } = await supabase
    .from('user_tms')
    .select('tm_number')
    .eq('user_id', userId)
  if (!error) for (const t of data ?? []) conjunto.add(Number(t.tm_number))

  const { data: tutores } = await supabase
    .from('user_tutors')
    .select('move_key')
    .eq('user_id', userId)
  for (const t of tutores ?? []) conjunto.add(chaveTutor(t.move_key))
  return conjunto
}

// tms: dados.tms de obterPokemonCompleto() (TMs/HMs e tutores); devolve só os que o jogador possui.
export function golpesDeTmPossuidos(tms, possuidos) {
  return (tms ?? []).filter((g) =>
    g.tm ? possuidos.has(g.tm) : possuidos.has(chaveTutor(g.chave))
  )
}

// { 'ice-beam': { nome, tipo, poder, categoria, ... }, ... }
export async function detalhesDosGolpesTm(chaves) {
  const lista = await emLotes(chaves, 10, async (chave) => {
    const dados = await buscarCache(`${API}/move/${chave}`)
    return golpeDaPokeApi(chave, dados)
  })
  return Object.fromEntries(lista.map((g) => [g.chave, g]))
}