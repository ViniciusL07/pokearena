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

// Golpes de dano que o Pokémon tem equipados (só os válidos). Vazio = usa o padrão automático.
export function golpesEquipados(golpes, nivel, moves) {
  const disponiveis = golpesDeDano(golpes, nivel)
  return (moves ?? []).map((c) => disponiveis.find((g) => g.chave === c)).filter(Boolean)
}

export function resumirGolpe(g) {
  return { chave: g.chave, nome: g.nome, tipo: g.tipo, poder: g.poder, categoria: g.categoria, nivel: g.nivel }
}

// Os "quantidade" golpes de dano de maior poder aprendidos até o nível (empate: o mais novo).
export function golpesMaisFortes(golpes, nivel, quantidade = 4) {
  return golpesDeDano(golpes, nivel)
    .sort((a, b) => b.poder - a.poder || b.nivel - a.nivel)
    .slice(0, quantidade)
}