// Regras da Elite 4 e do evento lendário (números vindos de game_config).

// Insígnias (só ginásios kind 'gym') que o jogador tem e quantas existem.
export async function contarInsignias(supabase, userId) {
  const [{ data: ginasios }, { data: minhas }] = await Promise.all([
    supabase.from('gyms').select('id').eq('kind', 'gym'),
    supabase.from('user_badges').select('gym_id').eq('user_id', userId),
  ])
  const ids = (ginasios ?? []).map((g) => g.id)
  const tem = new Set((minhas ?? []).map((b) => b.gym_id))
  return { total: ids.length, conquistadas: ids.filter((id) => tem.has(id)).length }
}

// Ids das espécies marcadas como 'legendary' no catálogo.
export async function idsLendarios(supabase) {
  const { data, error } = await supabase
    .from('pokemon_catalog')
    .select('pokemon_id')
    .eq('rarity', 'legendary')
  if (error) throw new Error(`Erro ao ler o catálogo: ${error.message}`)
  return (data ?? []).map((l) => l.pokemon_id)
}

export function temLendario(pokemonIds, lendarios) {
  const conjunto = new Set(lendarios)
  return pokemonIds.some((id) => conjunto.has(id))
}

// Nível dos adversários da Elite 4: maior nível + offset (+ bônus se houver lendário no time).
export function nivelElite(maiorNivel, cfg, comLendario) {
  const bonus = comLendario ? Number(cfg.elite4_legendary_bonus ?? 0) : 0
  const nivel = Math.round(maiorNivel + Number(cfg.elite4_level_offset ?? 0) + bonus)
  return Math.min(cfg.max_level, Math.max(1, nivel))
}

// Condições do evento lendário: todas as insígnias e sinergia máxima do time da run.
export async function eventoLendarioElegivel(supabase, userId, sinergiaDoTime, cfg) {
  if (Number(sinergiaDoTime) < Number(cfg.synergy_max)) return false
  const { total, conquistadas } = await contarInsignias(supabase, userId)
  return total > 0 && conquistadas >= total
}