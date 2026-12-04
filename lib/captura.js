export const DIFICULDADES = [
  { valor: 'easy', rotulo: 'Fácil' },
  { valor: 'medium', rotulo: 'Médio' },
  { valor: 'hard', rotulo: 'Difícil' },
  { valor: 'legendary', rotulo: 'Lendário' },
]

// Taxas base por dificuldade, lidas de game_config (cfg vem de getConfig()).
export function taxasDe(cfg) {
  return {
    easy: Number(cfg.catch_rate_easy ?? 0),
    medium: Number(cfg.catch_rate_medium ?? 0),
    hard: Number(cfg.catch_rate_hard ?? 0),
    legendary: Number(cfg.catch_rate_legendary ?? 0),
  }
}

// Chance (0 a 100) = min(100, taxa da dificuldade x valor da bola).
export function chanceCaptura(taxas, dificuldade, valorBola) {
  const taxa = Number(taxas[dificuldade] ?? 0)
  return Math.min(100, Math.max(0, taxa * Number(valorBola)))
}