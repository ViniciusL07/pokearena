export const TIPOS = [
  { valor: 'normal', rotulo: 'Normal' },
  { valor: 'fire', rotulo: 'Fogo' },
  { valor: 'water', rotulo: 'Água' },
  { valor: 'electric', rotulo: 'Elétrico' },
  { valor: 'grass', rotulo: 'Planta' },
  { valor: 'ice', rotulo: 'Gelo' },
  { valor: 'fighting', rotulo: 'Lutador' },
  { valor: 'poison', rotulo: 'Veneno' },
  { valor: 'ground', rotulo: 'Terra' },
  { valor: 'flying', rotulo: 'Voador' },
  { valor: 'psychic', rotulo: 'Psíquico' },
  { valor: 'bug', rotulo: 'Inseto' },
  { valor: 'rock', rotulo: 'Pedra' },
  { valor: 'ghost', rotulo: 'Fantasma' },
  { valor: 'dragon', rotulo: 'Dragão' },
  { valor: 'dark', rotulo: 'Sombrio' },
  { valor: 'steel', rotulo: 'Aço' },
  { valor: 'fairy', rotulo: 'Fada' },
]

export function rotuloTipo(valor) {
  return TIPOS.find((t) => t.valor === valor)?.rotulo ?? valor
}