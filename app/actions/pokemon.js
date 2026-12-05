'use server'

import { revalidatePath } from 'next/cache'
import { getUsuario } from '@/lib/auth'
import { getNumero } from '@/lib/config'
import { golpesDeDano, golpesPadrao } from '@/lib/golpes'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'
import { golpesDeTmPossuidos, tmsDoJogador } from '@/lib/tms'

const INICIAIS = [1, 4, 7]

export async function escolherInicial(pokemonId) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Faça login para continuar.' }

  const id = Number(pokemonId)
  if (!INICIAIS.includes(id)) return { erro: 'Escolha um dos três iniciais.' }

  const { count, error: erroContagem } = await supabase
    .from('owned_pokemon')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
  if (erroContagem) return { erro: 'Não foi possível verificar seus Pokémon.' }
  if (count > 0) return { ok: true }

  const nivel = await getNumero('starter_level')
  const dados = await obterPokemonCompleto(id)
  if (!dados) return { erro: 'Não foi possível consultar a PokéAPI. Tente de novo.' }

  const habilidade =
    (dados.habilidades.find((h) => !h.oculta) ?? dados.habilidades[0])?.nome ?? null

  const { data: novo, error } = await supabase
    .from('owned_pokemon')
    .insert({
      user_id: user.id,
      pokemon_id: id,
      level: nivel,
      xp: 0,
      ability: habilidade,
      moves: golpesPadrao(dados.golpes, nivel),
    })
    .select('id')
    .single()
  if (error) return { erro: `Erro ao criar o Pokémon: ${error.message}` }

  // Se algo falhar a partir daqui, tenta desfazer para permitir nova tentativa.
  async function desfazer(mensagem) {
    await supabase.from('owned_pokemon').delete().eq('id', novo.id)
    return { erro: mensagem }
  }

  const { error: erroDex } = await supabase
    .from('pokedex_entries')
    .upsert(
      { user_id: user.id, pokemon_id: id },
      { onConflict: 'user_id,pokemon_id', ignoreDuplicates: true }
    )
  if (erroDex) return desfazer(`Erro ao registrar na Pokédex: ${erroDex.message}`)

  const { data: time, error: erroTime } = await supabase
    .from('teams')
    .insert({ user_id: user.id, name: 'Meu Time' })
    .select('id')
    .single()
  if (erroTime) return desfazer(`Erro ao criar o time: ${erroTime.message}`)

  const { error: erroMembro } = await supabase
    .from('team_members')
    .insert({ team_id: time.id, owned_pokemon_id: novo.id, position: 1 })
  if (erroMembro) return desfazer(`Erro ao montar o time: ${erroMembro.message}`)

  revalidatePath('/meus-pokemon')
  revalidatePath('/times')
  return { ok: true }
}

export async function salvarPersonalizacao(ownedId, habilidade, golpes) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: 'Sessão expirada. Entre novamente.' }

  const { data: dono } = await supabase
    .from('owned_pokemon')
    .select('id, pokemon_id, level')
    .eq('id', ownedId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!dono) return { erro: 'Pokémon não encontrado.' }

  const dados = await obterPokemonCompleto(dono.pokemon_id)
  if (!dados) return { erro: 'Não foi possível consultar a PokéAPI. Tente de novo.' }

  if (!dados.habilidades.some((h) => h.nome === habilidade)) {
    return { erro: 'Habilidade inválida para este Pokémon.' }
  }

  const possuidos = await tmsDoJogador(supabase, user.id)
  const extras = golpesDeTmPossuidos(dados.tms, possuidos)
  const permitidos = new Set(golpesDeDano(dados.golpes, dono.level, extras).map((g) => g.chave))
  const lista = Array.isArray(golpes) ? golpes.map(String) : []
  if (
    lista.length > 4 ||
    new Set(lista).size !== lista.length ||
    lista.some((chave) => !permitidos.has(chave))
  ) {
    return { erro: 'Golpes inválidos: escolha até 4 golpes de dano já aprendidos.' }
  }

  const { error } = await supabase
    .from('owned_pokemon')
    .update({ ability: habilidade, moves: lista })
    .eq('id', ownedId)
    .eq('user_id', user.id)
  if (error) return { erro: `Erro ao salvar: ${error.message}` }

  revalidatePath('/meus-pokemon')
  revalidatePath(`/meus-pokemon/${ownedId}`)
  return { ok: true }
}