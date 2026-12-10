// XP necessário para sair do nível atual (cfg vem de getConfig()).
export function xpParaProximoNivel(nivel, cfg) {
  return Math.max(1, Math.floor(cfg.xp_curve_base * Math.pow(nivel, cfg.xp_curve_exponent)))
}

// XP (decimal) que UM Pokémon do nível nivelPokemon ganha por derrotar UM inimigo.
// Estilo jogos originais: quem tem nível menor que o inimigo ganha mais, quem tem maior ganha menos.
// xp_level_gap_exponent = 0 desliga a diferença (todos ganham igual).
export function xpPorInimigo(nivelInimigo, nivelPokemon, cfg, chefe = false) {
  const base =
    nivelInimigo * cfg.xp_per_enemy_level * (chefe ? cfg.boss_xp_multiplier : 1)
  const expoente = Number(cfg.xp_level_gap_exponent ?? 0)
  if (expoente === 0) return base
  const razao = (2 * nivelInimigo + 10) / (nivelInimigo + nivelPokemon + 10)
  return base * Math.pow(razao, expoente)
}