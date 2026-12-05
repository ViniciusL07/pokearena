// Status em batalha. Os números vêm de game_config (chaves status_*).
export const ROTULO_STATUS = {
  sleep: 'sono',
  burn: 'queimadura',
  poison: 'veneno',
  paralysis: 'paralisia',
  freeze: 'congelamento',
  confusion: 'confusão',
}

export const FRASE_STATUS = {
  sleep: 'caiu no sono!',
  burn: 'foi queimado!',
  poison: 'foi envenenado!',
  paralysis: 'foi paralisado!',
  freeze: 'foi congelado!',
}

export const STATUS_SUPORTADOS = new Set(Object.keys(ROTULO_STATUS))

// Regras de tipo (não são números de balanceamento): quem não pega o status.
export const IMUNE_A_STATUS = {
  burn: ['fire'],
  freeze: ['ice'],
  poison: ['poison', 'steel'],
  paralysis: ['electric'],
}

// cfg vem de getConfig(). Valores padrão só são usados se a chave não existir.
export function statusDe(cfg = {}) {
  const n = (chave, padrao) => {
    const v = cfg?.[chave]
    return v !== undefined && v !== null && Number.isFinite(Number(v)) ? Number(v) : padrao
  }
  return {
    sonoMin: n('status_sleep_min_turns', 1),
    sonoMax: n('status_sleep_max_turns', 3),
    degelo: n('status_freeze_thaw_chance', 20),
    paralisiaFalha: n('status_paralysis_skip_chance', 25),
    paralisiaVelocidade: n('status_paralysis_speed_multiplier', 0.5),
    queimaduraDano: n('status_burn_damage_percent', 6.25),
    queimaduraAtaque: n('status_burn_attack_multiplier', 0.5),
    venenoDano: n('status_poison_damage_percent', 12.5),
    confusaoMin: n('status_confusion_min_turns', 2),
    confusaoMax: n('status_confusion_max_turns', 4),
    confusaoAuto: n('status_confusion_self_hit_chance', 33),
    confusaoPoder: n('status_confusion_power', 40),
  }
}