// Tiers de NPC, do mais fraco ao mais forte. 'legendary' fica de fora (só pelo evento lendário).
// 'especies' e 'nivel' são chaves de game_config; sem elas, o tier está sempre liberado.
export const TIERS = [
  { chave: 'very_common', rotulo: 'Muito comum' },
  { chave: 'common', rotulo: 'Comum', especies: 'common_unlock_captured', nivel: 'common_unlock_level' },
  { chave: 'rare', rotulo: 'Raro', especies: 'rare_unlock_captured', nivel: 'rare_unlock_level' },
  {
    chave: 'super_rare',
    rotulo: 'Super raro',
    especies: 'super_rare_unlock_captured',
    nivel: 'super_rare_unlock_level',
  },
]

// { very_common: 50, common: 35, ... } lido de game_config (tier_weight_<tier>).
export function pesosDe(cfg) {
  return Object.fromEntries(
    TIERS.map((t) => [t.chave, Math.max(0, Number(cfg[`tier_weight_${t.chave}`] ?? 0))])
  )
}

// Tiers liberados: as DUAS condições (espécies na Pokédex e maior nível do time).
export function tiersLiberados(cfg, especiesObtidas, maiorNivel) {
  return TIERS.filter(
    (t) =>
      !t.especies ||
      (especiesObtidas >= Number(cfg[t.especies] ?? 0) && maiorNivel >= Number(cfg[t.nivel] ?? 0))
  ).map((t) => t.chave)
}

// porTier: { very_common: [ids], common: [ids], ... }; pesos: { very_common: n, ... }.
// Para cada vaga sorteia o tier por peso e depois a espécie. Evita repetir espécie no mesmo time
// enquanto houver opção; se o catálogo for pequeno demais, permite repetir.
export function sortearEspecies(porTier, pesos, quantidade) {
  const escolhidos = []
  for (let i = 0; i < quantidade; i++) {
    for (const permitirRepetida of [false, true]) {
      const livres = (t) =>
        porTier[t].filter((id) => permitirRepetida || !escolhidos.includes(id))
      const tiers = Object.keys(porTier).filter((t) => livres(t).length > 0)
      if (tiers.length === 0) continue

      const total = tiers.reduce((soma, t) => soma + (pesos[t] ?? 0), 0)
      const ativos = total > 0 ? tiers.filter((t) => (pesos[t] ?? 0) > 0) : tiers
      let sorte = Math.random() * (total > 0 ? total : ativos.length)
      let tier = ativos[ativos.length - 1]
      for (const t of ativos) {
        sorte -= total > 0 ? pesos[t] : 1
        if (sorte < 0) {
          tier = t
          break
        }
      }

      const pool = livres(tier)
      escolhidos.push(pool[Math.floor(Math.random() * pool.length)])
      break
    }
  }
  return escolhidos
}