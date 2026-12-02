function acharNo(no, id) {
  if (!no) return null
  if (no.id === id) return no
  for (const filho of no.filhos) {
    const achado = acharNo(filho, id)
    if (achado) return achado
  }
  return null
}

export function proximasEvolucoes(arvore, pokemonId, nivelFallback) {
  const no = acharNo(arvore, pokemonId)
  if (!no) return []

  return no.filhos.map((f) => {
    const m = /Nível (\d+)/.exec(f.requisito ?? '')
    return {
      id: f.id,
      nome: f.nome,
      requisito: f.requisito,
      porNivel: Boolean(m),
      nivel: m ? Number(m[1]) : nivelFallback,
    }
  })
}