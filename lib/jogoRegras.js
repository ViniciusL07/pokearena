// XP necessário para sair do nível atual (cfg vem de getConfig()).
export function xpParaProximoNivel(nivel, cfg) {
  return Math.max(1, Math.floor(cfg.xp_curve_base * Math.pow(nivel, cfg.xp_curve_exponent)))
}