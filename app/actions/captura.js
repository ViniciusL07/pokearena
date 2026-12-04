'use server'

import { revalidatePath } from 'next/cache'
import { getUsuario } from '@/lib/auth'
import { chanceCaptura, taxasDe } from '@/lib/captura'
import { getConfig } from '@/lib/config'
import { golpesPadrao } from '@/lib/golpes'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'

const SESSAO_EXPIRADA = 'Sessão expirada. Entre novamente.'

// Devolve 1 bola ao inventário (melhor esforço, usado quando algo falha depois do consumo).
async function devolverBola(supabase, userId, chave) {
  const { data } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('user_id', userId)
    .eq('item_key', chave)
    .maybeSingle()
  await supabase
    .from('inventory')
    .upsert(
      { user_id: userId, item_key: chave, quantity: (data?.quantity ?? 0) + 1 },
      { onConflict: 'user_id,item_key' }
    )
}

// Restaura a run ao estado anterior à captura e devolve a bola.
async function desfazer(supabase, userId, run, chaveBola) {
  await supabase
    .from('runs')
    .update({
      defeated: run.defeated,
      state: { ...run.state, versao: (run.state?.versao ?? 0) + 2 },
    })
    .eq('id', run.id)
    .eq('user_id', userId)
  await devolverBola(supabase, userId, chaveBola)
}

// Uma tentativa de captura: indice = posição em runs.defeated; o Pokémon não foge.
export async function tentarCaptura(runId, indice, chaveBola) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: SESSAO_EXPIRADA }

  const { data: run } = await supabase
    .from('runs')
    .select('*')
    .eq('id', runId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!run) return { erro: 'Run não encontrada.' }
  if (run.status !== 'capture') return { erro: 'Esta run não está na fase de captura.' }
  if (run.kind !== 'normal') return { erro: 'Desafios de ginásio não têm captura.' }

  const i = Number(indice)
  const lista = run.defeated ?? []
  if (!Number.isInteger(i) || i < 0 || i >= lista.length) return { erro: 'Pokémon inválido.' }
  const alvo = lista[i]
  if (alvo.capturado) return { erro: 'Esse Pokémon já foi capturado.' }

  // Bola: precisa existir como 'ball' e estar no inventário.
  const { data: item } = await supabase
    .from('items')
    .select('key, kind, value')
    .eq('key', String(chaveBola))
    .maybeSingle()
  if (!item || item.kind !== 'ball') return { erro: 'Bola inválida.' }

  const { data: inv } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('user_id', user.id)
    .eq('item_key', item.key)
    .maybeSingle()
  if (!inv || inv.quantity < 1) return { erro: 'Você não tem essa bola.' }

  let cfg, catalogo, dados
  try {
    cfg = await getConfig()
    const { data } = await supabase
      .from('pokemon_catalog')
      .select('catch_difficulty')
      .eq('pokemon_id', alvo.pokemonId)
      .maybeSingle()
    catalogo = data
    dados = await obterPokemonCompleto(alvo.pokemonId)
  } catch (e) {
    return { erro: e.message || 'Não foi possível preparar a captura.' }
  }
  if (!dados) return { erro: 'Não foi possível consultar a PokéAPI. Tente de novo.' }

  const dificuldade = catalogo?.catch_difficulty ?? 'easy'
  const chance = chanceCaptura(taxasDe(cfg), dificuldade, item.value)
  const capturou = Math.random() * 100 < chance

  // 1) Consome a bola (checa a quantidade lida, evitando uso duplo).
  const { data: consumida } = await supabase
    .from('inventory')
    .update({ quantity: inv.quantity - 1 })
    .eq('user_id', user.id)
    .eq('item_key', item.key)
    .eq('quantity', inv.quantity)
    .select('item_key')
  if (!consumida?.length) return { erro: 'Seu inventário mudou. Tente novamente.' }

  // 2) Grava a run com trava de versão (uma tentativa por vez).
  const versao = run.state?.versao ?? 0
  const novoDefeated = capturou
    ? lista.map((d, j) => (j === i ? { ...d, capturado: true } : d))
    : lista
  const { data: salvo, error: erroRun } = await supabase
    .from('runs')
    .update({ defeated: novoDefeated, state: { ...run.state, versao: versao + 1 } })
    .eq('id', run.id)
    .eq('user_id', user.id)
    .eq('status', 'capture')
    .eq('state->>versao', String(versao))
    .select('id')
  if (erroRun || !salvo?.length) {
    await devolverBola(supabase, user.id, item.key)
    return { erro: 'A captura foi alterada em outro lugar. Recarregue a página e tente de novo.' }
  }

  const resposta = {
    ok: true,
    capturou,
    chance,
    nome: dados.nome,
    chave: item.key,
    quantidade: inv.quantity - 1,
    capturados: novoDefeated.map((d) => Boolean(d.capturado)),
  }
  if (!capturou) return resposta

  // 3) Capturou: cria o Pokémon (nível do inimigo) e registra na Pokédex.
  const habilidade =
    (dados.habilidades.find((h) => !h.oculta) ?? dados.habilidades[0])?.nome ?? null
  const { error: erroIns } = await supabase.from('owned_pokemon').insert({
    user_id: user.id,
    pokemon_id: dados.id,
    level: alvo.nivel,
    xp: 0,
    ability: habilidade,
    moves: golpesPadrao(dados.golpes, alvo.nivel),
  })
  if (erroIns) {
    await desfazer(supabase, user.id, run, item.key)
    return { erro: `Erro ao salvar o Pokémon capturado: ${erroIns.message}. A bola foi devolvida.` }
  }

  const { error: erroDex } = await supabase
    .from('pokedex_entries')
    .upsert(
      { user_id: user.id, pokemon_id: dados.id },
      { onConflict: 'user_id,pokemon_id', ignoreDuplicates: true }
    )

  revalidatePath('/meus-pokemon')
  revalidatePath('/times')
  revalidatePath('/pokedex')

  if (erroDex) {
    return { ...resposta, erro: `Capturado, mas houve erro na Pokédex: ${erroDex.message}` }
  }
  return resposta
}