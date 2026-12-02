// golpes: lista de obterPokemonCompleto(), já ordenada por nível.
export function golpesDeDano(golpes, nivel) {
  const vistos = new Set()
  const resultado = []
  for (const g of golpes) {
    if (g.poder == null || g.nivel > nivel || vistos.has(g.chave)) continue
    vistos.add(g.chave)
    resultado.push(g)
  }
  return resultado
}

// Padrão: os 4 golpes de dano mais recentes. Retorna só as chaves.
export function golpesPadrao(golpes, nivel) {
  return golpesDeDano(golpes, nivel)
    .slice(-4)
    .map((g) => g.chave)
}