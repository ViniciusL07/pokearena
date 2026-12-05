'use server'

import { revalidatePath } from 'next/cache'
import { getUsuario } from '@/lib/auth'
import { contarInsignias } from '@/lib/elite'

// Limite técnico por compra (não é um número de balanceamento do jogo).
const MAX_POR_COMPRA = 99

async function devolverDinheiro(supabase, userId, valor) {
  const { data } = await supabase.from('profiles').select('money').eq('id', userId).single()
  if (data) {
    await supabase
      .from('profiles')
      .update({ money: data.money + valor })
      .eq('id', userId)
  }
}

export async function comprarItem(chave, quantidade) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const q = Number(quantidade)
  if (!Number.isInteger(q) || q < 1 || q > MAX_POR_COMPRA) {
    return { erro: `Quantidade inválida (1 a ${MAX_POR_COMPRA}).` }
  }

  const { data: runs } = await supabase
    .from('runs')
    .select('id')
    .eq('user_id', user.id)
    .in('status', ['active', 'capture'])
    .limit(1)
  if (runs?.length) return { erro: 'A loja só abre fora de uma run. Termine a run atual.' }

  const { data: item } = await supabase
    .from('items')
    .select('key, price')
    .eq('key', String(chave))
    .maybeSingle()
  if (!item) return { erro: 'Item não encontrado.' }

  const total = item.price * q
  const { data: perfil } = await supabase
    .from('profiles')
    .select('money')
    .eq('id', user.id)
    .single()
  if (!perfil) return { erro: 'Perfil não encontrado.' }
  if (perfil.money < total) return { erro: 'Dinheiro insuficiente.' }

  // Debita só se o saldo ainda for o que lemos (evita gastar o mesmo dinheiro duas vezes).
  const { data: debitado } = await supabase
    .from('profiles')
    .update({ money: perfil.money - total })
    .eq('id', user.id)
    .eq('money', perfil.money)
    .select('id')
  if (!debitado?.length) return { erro: 'Seu saldo mudou. Tente novamente.' }

  const { data: inv } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('user_id', user.id)
    .eq('item_key', item.key)
    .maybeSingle()

  const novaQuantidade = (inv?.quantity ?? 0) + q
  let falhou = false
  if (inv) {
    const { data } = await supabase
      .from('inventory')
      .update({ quantity: novaQuantidade })
      .eq('user_id', user.id)
      .eq('item_key', item.key)
      .eq('quantity', inv.quantity)
      .select('item_key')
    falhou = !data?.length
  } else {
    const { error } = await supabase
      .from('inventory')
      .insert({ user_id: user.id, item_key: item.key, quantity: novaQuantidade })
    falhou = Boolean(error)
  }

  if (falhou) {
    await devolverDinheiro(supabase, user.id, total)
    return { erro: 'Não foi possível concluir a compra. Seu dinheiro foi devolvido; tente de novo.' }
  }

  revalidatePath('/loja')
  return { ok: true, dinheiro: perfil.money - total, quantidade: novaQuantidade, gasto: total }
}

export async function comprarTm(numero) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const n = Number(numero)
  if (!Number.isInteger(n) || n < 1 || n > 200) return { erro: 'TM inválida.' }

  const { data: runs } = await supabase
    .from('runs')
    .select('id')
    .eq('user_id', user.id)
    .in('status', ['active', 'capture'])
    .limit(1)
  if (runs?.length) return { erro: 'A loja só abre fora de uma run. Termine a run atual.' }

  const { data: tm } = await supabase
    .from('tm_catalog')
    .select('tm_number, price')
    .eq('tm_number', n)
    .maybeSingle()
  if (!tm) return { erro: 'TM não encontrada.' }

  const { data: jaTem } = await supabase
    .from('user_tms')
    .select('tm_number')
    .eq('user_id', user.id)
    .eq('tm_number', n)
    .maybeSingle()
  if (jaTem) return { erro: 'Você já tem esta TM.' }

  const { data: perfil } = await supabase
    .from('profiles')
    .select('money')
    .eq('id', user.id)
    .single()
  if (!perfil) return { erro: 'Perfil não encontrado.' }
  if (perfil.money < tm.price) return { erro: 'Dinheiro insuficiente.' }

  const { data: debitado } = await supabase
    .from('profiles')
    .update({ money: perfil.money - tm.price })
    .eq('id', user.id)
    .eq('money', perfil.money)
    .select('id')
  if (!debitado?.length) return { erro: 'Seu saldo mudou. Tente novamente.' }

  const { error } = await supabase.from('user_tms').insert({ user_id: user.id, tm_number: n })
  if (error) {
    await devolverDinheiro(supabase, user.id, tm.price)
    return { erro: 'Não foi possível concluir a compra. Seu dinheiro foi devolvido.' }
  }

  revalidatePath('/loja/tms')
  revalidatePath('/meus-pokemon')
  return { ok: true, dinheiro: perfil.money - tm.price, gasto: tm.price }
}

// Move Tutor: compra única, com requisitos (espécies na Pokédex e insígnias) lidos de tutor_catalog.
export async function comprarTutor(chave) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const { data: runs } = await supabase
    .from('runs')
    .select('id')
    .eq('user_id', user.id)
    .in('status', ['active', 'capture'])
    .limit(1)
  if (runs?.length) return { erro: 'A loja só abre fora de uma run. Termine a run atual.' }

  const { data: tutor } = await supabase
    .from('tutor_catalog')
    .select('move_key, price, min_species, min_badges')
    .eq('move_key', String(chave))
    .maybeSingle()
  if (!tutor) return { erro: 'Golpe de tutor não encontrado.' }

  const { data: jaTem } = await supabase
    .from('user_tutors')
    .select('move_key')
    .eq('user_id', user.id)
    .eq('move_key', tutor.move_key)
    .maybeSingle()
  if (jaTem) return { erro: 'Você já aprendeu este golpe de tutor.' }

  const [{ count: especies }, insignias] = await Promise.all([
    supabase
      .from('pokedex_entries')
      .select('pokemon_id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    contarInsignias(supabase, user.id),
  ])
  if ((especies ?? 0) < tutor.min_species) {
    return { erro: `Exige ${tutor.min_species} espécies na Pokédex (você tem ${especies ?? 0}).` }
  }
  if (insignias.conquistadas < tutor.min_badges) {
    return { erro: `Exige ${tutor.min_badges} insígnias (você tem ${insignias.conquistadas}).` }
  }

  const { data: perfil } = await supabase
    .from('profiles')
    .select('money')
    .eq('id', user.id)
    .single()
  if (!perfil) return { erro: 'Perfil não encontrado.' }
  if (perfil.money < tutor.price) return { erro: 'Dinheiro insuficiente.' }

  const { data: debitado } = await supabase
    .from('profiles')
    .update({ money: perfil.money - tutor.price })
    .eq('id', user.id)
    .eq('money', perfil.money)
    .select('id')
  if (!debitado?.length) return { erro: 'Seu saldo mudou. Tente novamente.' }

  const { error } = await supabase
    .from('user_tutors')
    .insert({ user_id: user.id, move_key: tutor.move_key })
  if (error) {
    await devolverDinheiro(supabase, user.id, tutor.price)
    return { erro: 'Não foi possível concluir a compra. Seu dinheiro foi devolvido.' }
  }

  revalidatePath('/loja/tutores')
  revalidatePath('/meus-pokemon')
  return { ok: true, dinheiro: perfil.money - tutor.price, gasto: tutor.price }
}