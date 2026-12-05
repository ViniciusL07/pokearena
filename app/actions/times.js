'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getUsuario } from '@/lib/auth'
import { getConfig } from '@/lib/config'

const MAX_MEMBROS = 6

function nomeValido(bruto) {
  const nome = String(bruto ?? '').trim()
  return nome.length >= 1 && nome.length <= 40 ? nome : null
}

export async function criarTime(formData) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const nome = nomeValido(formData.get('nome'))
  if (!nome) return { erro: 'O nome do time deve ter de 1 a 40 caracteres.' }

  const { data, error } = await supabase
    .from('teams')
    .insert({ user_id: user.id, name: nome })
    .select('id')
    .single()
  if (error) return { erro: `Erro ao criar o time: ${error.message}` }

  revalidatePath('/times')
  redirect(`/times/${data.id}`)
}

export async function renomearTime(timeId, nomeBruto) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const nome = nomeValido(nomeBruto)
  if (!nome) return { erro: 'O nome do time deve ter de 1 a 40 caracteres.' }

  const { data, error } = await supabase
    .from('teams')
    .update({ name: nome })
    .eq('id', timeId)
    .eq('user_id', user.id)
    .select('id')
  if (error) return { erro: `Erro ao renomear: ${error.message}` }
  if (!data?.length) return { erro: 'Time não encontrado.' }

  revalidatePath('/times')
  revalidatePath(`/times/${timeId}`)
  return { ok: true }
}

export async function excluirTime(timeId) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const { data: time } = await supabase
    .from('teams')
    .select('id')
    .eq('id', timeId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!time) return { erro: 'Time não encontrado.' }

  let { error } = await supabase.from('teams').delete().eq('id', timeId).eq('user_id', user.id)

  // Sem ON DELETE CASCADE nos membros: apaga os membros e tenta de novo.
  if (error?.message?.includes('team_members')) {
    await supabase.from('team_members').delete().eq('team_id', timeId)
    ;({ error } = await supabase.from('teams').delete().eq('id', timeId).eq('user_id', user.id))
  }

  if (error) {
    return {
      erro: 'Não foi possível excluir. Este time pode estar ligado ao histórico de runs.',
    }
  }

  revalidatePath('/times')
  return { ok: true }
}

// Define a formação inteira: ordem da lista = posição 1..n.
// Cada Pokémon removido ou trocado tira synergy_loss_per_swap de sinergia (mínimo 0).
export async function definirMembros(timeId, ownedIds) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const lista = Array.isArray(ownedIds) ? ownedIds.map(String) : []
  if (lista.length > MAX_MEMBROS) return { erro: `Um time tem no máximo ${MAX_MEMBROS} Pokémon.` }
  if (new Set(lista).size !== lista.length) return { erro: 'Pokémon repetido no time.' }

  const { data: time } = await supabase
    .from('teams')
    .select('id, synergy_points')
    .eq('id', timeId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!time) return { erro: 'Time não encontrado.' }

  if (lista.length > 0) {
    const { data: donos } = await supabase
      .from('owned_pokemon')
      .select('id')
      .eq('user_id', user.id)
      .in('id', lista)
    if ((donos?.length ?? 0) !== lista.length) {
      return { erro: 'Algum Pokémon não pertence a você.' }
    }
  }

  const { data: antigos } = await supabase
    .from('team_members')
    .select('owned_pokemon_id, position')
    .eq('team_id', timeId)

  const { error: erroApagar } = await supabase
    .from('team_members')
    .delete()
    .eq('team_id', timeId)
  if (erroApagar) return { erro: `Erro ao atualizar o time: ${erroApagar.message}` }

  if (lista.length > 0) {
    const { error } = await supabase.from('team_members').insert(
      lista.map((id, i) => ({ team_id: timeId, owned_pokemon_id: id, position: i + 1 }))
    )
    if (error) {
      // Restaura a formação anterior.
      if (antigos?.length) {
        await supabase
          .from('team_members')
          .insert(antigos.map((a) => ({ team_id: timeId, ...a })))
      }
      return { erro: `Erro ao salvar o time: ${error.message}` }
    }
  }

  // Pokémon que estavam no time e saíram (reordenar ou só adicionar não conta).
  const removidos = (antigos ?? []).filter(
    (a) => !lista.includes(String(a.owned_pokemon_id))
  ).length
  const atual = Number(time.synergy_points ?? 0)
  let sinergia = atual
  let perdeu = 0

  if (removidos > 0 && atual > 0) {
    const cfg = await getConfig()
    const perda = Number(cfg.synergy_loss_per_swap ?? 2)
    sinergia = Math.max(0, Math.round((atual - removidos * perda) * 100) / 100)
    perdeu = Math.round((atual - sinergia) * 100) / 100
    if (perdeu > 0) {
      await supabase
        .from('teams')
        .update({ synergy_points: sinergia })
        .eq('id', timeId)
        .eq('user_id', user.id)
    }
  }

  revalidatePath('/times')
  revalidatePath(`/times/${timeId}`)
  return { ok: true, perdeu, sinergia }
}