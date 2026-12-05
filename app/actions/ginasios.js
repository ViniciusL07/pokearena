'use server'

import { revalidatePath } from 'next/cache'
import { getUsuario } from '@/lib/auth'
import { getConfig } from '@/lib/config'
import { contarInsignias, idsLendarios, nivelElite, temLendario } from '@/lib/elite'
import { limitar, montarLutaTreinador, montarTimeJogador } from '@/lib/runs'

const SESSAO_EXPIRADA = 'Sessão expirada. Entre novamente.'

function treinadoresValidos(lista) {
  return (
    Array.isArray(lista) &&
    lista.length >= 1 &&
    lista.every(
      (t) =>
        typeof t?.name === 'string' &&
        Array.isArray(t.pokemon) &&
        t.pokemon.length >= 1
    )
  )
}

// tipo: 'gym' (gymId obrigatório) ou 'elite4' (usa a linha kind 'elite4').
async function iniciarDesafio(tipo, gymId, timeId) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: SESSAO_EXPIRADA }

  const { data: existente } = await supabase
    .from('runs')
    .select('id')
    .eq('user_id', user.id)
    .in('status', ['active', 'capture'])
    .limit(1)
  if (existente?.length) return { erro: 'Você já tem uma run em andamento.' }

  let consulta = supabase.from('gyms').select('id, kind, name, synergy_required, trainers')
  if (tipo === 'elite4') {
    consulta = consulta.eq('kind', 'elite4').order('id', { ascending: true }).limit(1)
  } else {
    const id = Number(gymId)
    if (!Number.isInteger(id)) return { erro: 'Ginásio inválido.' }
    consulta = consulta.eq('id', id)
  }
  const { data: gym } = await consulta.maybeSingle()
  if (!gym || gym.kind !== tipo) {
    return { erro: tipo === 'elite4' ? 'Elite 4 não encontrada.' : 'Ginásio não encontrado.' }
  }

  if (!treinadoresValidos(gym.trainers)) {
    return { erro: 'Os treinadores deste desafio estão mal configurados. Avise um administrador.' }
  }

  const { data: time } = await supabase
    .from('teams')
    .select('id, synergy_points')
    .eq('id', timeId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!time) return { erro: 'Time não encontrado.' }
  if (time.synergy_points < gym.synergy_required) {
    return {
      erro: `Sinergia insuficiente: ${gym.name} exige ${gym.synergy_required} (este time tem ${time.synergy_points}).`,
    }
  }

  if (tipo === 'elite4') {
    const { total, conquistadas } = await contarInsignias(supabase, user.id)
    if (total === 0 || conquistadas < total) {
      return { erro: `A Elite 4 exige todas as insígnias (você tem ${conquistadas}/${total}).` }
    }
  } else {
    const { data: anterior } = await supabase
      .from('gyms')
      .select('id, name, badge_name')
      .eq('kind', 'gym')
      .lt('id', gym.id)
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (anterior) {
      const { data: tem } = await supabase
        .from('user_badges')
        .select('gym_id')
        .eq('user_id', user.id)
        .eq('gym_id', anterior.id)
        .maybeSingle()
      if (!tem) {
        return {
          erro: `Você precisa da insígnia ${anterior.badge_name || anterior.name} antes de desafiar ${gym.name}.`,
        }
      }
    }
  }

  const { data: membros } = await supabase
    .from('team_members')
    .select('owned_pokemon_id, position')
    .eq('team_id', time.id)
    .order('position', { ascending: true })
  if (!membros?.length) return { erro: 'O time está vazio. Adicione Pokémon antes de desafiar.' }
  const ids = membros.map((m) => m.owned_pokemon_id)

  try {
    const cfg = await getConfig()
    const jogador = await montarTimeJogador(supabase, user.id, ids)
    const maior = Math.max(...jogador.map((p) => p.nivel))

    let nivel
    if (tipo === 'elite4') {
      const lendarios = await idsLendarios(supabase)
      const comLendario = temLendario(
        jogador.map((p) => p.pokemonId),
        lendarios
      )
      nivel = nivelElite(maior, cfg, comLendario)
    } else {
      nivel = limitar(Math.round(maior + cfg.gym_level_offset), 1, cfg.max_level)
    }

    const luta = await montarLutaTreinador({
      jogador,
      treinador: gym.trainers[0],
      nivel,
    })

    const estado = {
      versao: 0,
      membros: ids,
      tamanhoTime: ids.length,
      npcsVencidos: 0,
      pendentes: [],
      premio: null,
      treinadores: gym.trainers,
      ...luta,
    }

    const { error } = await supabase.from('runs').insert({
      user_id: user.id,
      team_id: time.id,
      kind: tipo,
      gym_id: gym.id,
      status: 'active',
      npc_index: 0,
      total_npcs: gym.trainers.length,
      base_level: nivel,
      candy_key: null,
      legendary_event: false,
      xp_earned: 0,
      money_earned: 0,
      defeated: [],
      state: estado,
    })
    if (error) return { erro: `Erro ao criar o desafio: ${error.message}` }
  } catch (e) {
    return { erro: e.message || 'Não foi possível iniciar o desafio.' }
  }

  revalidatePath('/run')
  revalidatePath('/elite-quatro')
  return { ok: true }
}

export async function iniciarGinasio(gymId, timeId) {
  return iniciarDesafio('gym', gymId, timeId)
}

export async function iniciarEliteQuatro(timeId) {
  return iniciarDesafio('elite4', null, timeId)
}