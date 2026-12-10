'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getUsuario } from '@/lib/auth'
import { getConfig, limparCacheConfig } from '@/lib/config'
import { buscarCache, calcularClassificacao, emLotes } from '@/lib/classificacao'
import { golpesPadrao } from '@/lib/golpes'
import { nomeBonito, TOTAL_POKEMON } from '@/lib/pokemon'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'
import { registrarNaPokedex } from '@/lib/pokedex'

const API = 'https://pokeapi.co/api/v2'
const RARIDADES = ['very_common', 'common', 'rare', 'super_rare', 'legendary']
const DIFICULDADES = ['easy', 'medium', 'hard', 'legendary']
const NEGADO = { erro: 'Acesso negado: apenas administradores.' }

// Confere sessão e is_admin no servidor. Retorna null se não for admin.
async function admin() {
  const { supabase, user } = await getUsuario()
  if (!user) return null
  const { data } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()
  if (!data?.is_admin) return null
  return { supabase, user }
}

// Inteiro dentro de [min, max] ou null.
function inteiro(valor, min, max) {
  if (valor === '' || valor === null || valor === undefined) return null
  const n = Number(valor)
  return Number.isInteger(n) && n >= min && n <= max ? n : null
}

/* ------------------------------ Configurações ------------------------------ */

export async function salvarConfig(valores) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const entradas = Object.entries(valores ?? {})
  if (entradas.length === 0) return { erro: 'Nada para salvar.' }
  for (const [chave, valor] of entradas) {
    if (valor === '' || !Number.isFinite(Number(valor))) {
      return { erro: `Valor inválido na configuração "${chave}".` }
    }
  }

  const resultados = await Promise.all(
    entradas.map(([chave, valor]) =>
      ctx.supabase
        .from('game_config')
        .update({ value: Number(valor) })
        .eq('key', chave)
        .select('key')
    )
  )
  const falha = resultados.find((r) => r.error || !r.data?.length)
  if (falha) {
    return { erro: falha.error?.message ?? 'Alguma configuração não pôde ser salva.' }
  }

  limparCacheConfig()
  revalidatePath('/admin/config')
  return { ok: true }
}

/* ---------------------------------- Itens ---------------------------------- */

export async function salvarItem(chave, preco, valor) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const p = inteiro(preco, 0, 1_000_000)
  const v = Number(valor)
  if (p === null) return { erro: 'Preço inválido (inteiro de 0 a 1.000.000).' }
  if (valor === '' || !Number.isFinite(v) || v <= 0) {
    return { erro: 'O valor deve ser um número maior que zero.' }
  }

  const { data, error } = await ctx.supabase
    .from('items')
    .update({ price: p, value: v })
    .eq('key', String(chave))
    .select('key')
  if (error) return { erro: error.message }
  if (!data?.length) return { erro: 'Item não encontrado ou sem permissão.' }

  limparCacheConfig()
  revalidatePath('/admin/itens')
  revalidatePath('/loja')
  return { ok: true }
}

/* ----------------------------------- TMs ----------------------------------- */

export async function salvarPrecosTms(alteracoes) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const lista = Array.isArray(alteracoes) ? alteracoes : []
  if (lista.length === 0) return { erro: 'Nenhuma alteração para salvar.' }
  if (lista.length > 99) return { erro: 'Alterações demais.' }
  for (const a of lista) {
    if (inteiro(a?.tm_number, 1, 200) === null || inteiro(a?.price, 0, 1_000_000) === null) {
      return { erro: 'Dados inválidos (preço inteiro de 0 a 1.000.000).' }
    }
  }

  const resultados = await Promise.all(
    lista.map((a) =>
      ctx.supabase
        .from('tm_catalog')
        .update({ price: Number(a.price) })
        .eq('tm_number', Number(a.tm_number))
        .select('tm_number')
    )
  )
  const falha = resultados.find((r) => r.error || !r.data?.length)
  if (falha) return { erro: falha.error?.message ?? 'Alguma TM não pôde ser salva.' }

  revalidatePath('/admin/tms')
  revalidatePath('/loja/tms')
  return { ok: true }
}

/* --------------------------------- Tutores --------------------------------- */

export async function salvarTutores(alteracoes) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const lista = Array.isArray(alteracoes) ? alteracoes : []
  if (lista.length === 0) return { erro: 'Nenhuma alteração para salvar.' }
  if (lista.length > 100) return { erro: 'Alterações demais.' }
  for (const a of lista) {
    if (
      !a?.move_key ||
      inteiro(a.price, 0, 1_000_000) === null ||
      inteiro(a.min_species, 0, TOTAL_POKEMON) === null ||
      inteiro(a.min_badges, 0, 99) === null
    ) {
      return { erro: 'Dados inválidos (preço, espécies e insígnias devem ser inteiros).' }
    }
  }

  const resultados = await Promise.all(
    lista.map((a) =>
      ctx.supabase
        .from('tutor_catalog')
        .update({
          price: Number(a.price),
          min_species: Number(a.min_species),
          min_badges: Number(a.min_badges),
        })
        .eq('move_key', String(a.move_key))
        .select('move_key')
    )
  )
  const falha = resultados.find((r) => r.error || !r.data?.length)
  if (falha) return { erro: falha.error?.message ?? 'Algum golpe não pôde ser salvo.' }

  revalidatePath('/admin/tutores')
  revalidatePath('/loja/tutores')
  return { ok: true }
}


/* --------------------------------- Catálogo -------------------------------- */

export async function salvarCatalogo(alteracoes) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const lista = Array.isArray(alteracoes) ? alteracoes : []
  if (lista.length === 0) return { erro: 'Nenhuma alteração para salvar.' }
  if (lista.length > TOTAL_POKEMON) return { erro: 'Alterações demais.' }

  for (const a of lista) {
    if (
      inteiro(a?.pokemon_id, 1, TOTAL_POKEMON) === null ||
      !RARIDADES.includes(a?.rarity) ||
      !DIFICULDADES.includes(a?.catch_difficulty)
    ) {
      return { erro: 'Dados inválidos no catálogo.' }
    }
  }

  const resultados = await Promise.all(
    lista.map((a) =>
      ctx.supabase
        .from('pokemon_catalog')
        .update({ rarity: a.rarity, catch_difficulty: a.catch_difficulty })
        .eq('pokemon_id', Number(a.pokemon_id))
        .select('pokemon_id')
    )
  )
  const falha = resultados.find((r) => r.error || !r.data?.length)
  if (falha) return { erro: falha.error?.message ?? 'Algum Pokémon não pôde ser salvo.' }

  revalidatePath('/admin/catalogo')
  return { ok: true }
}

export async function classificarAutomaticamente() {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const { data: atuais } = await ctx.supabase
    .from('pokemon_catalog')
    .select('pokemon_id, rarity')
  const lendarios = (atuais ?? [])
    .filter((l) => l.rarity === 'legendary')
    .map((l) => l.pokemon_id)

  let linhas
  try {
    linhas = await calcularClassificacao(lendarios)
  } catch {
    return { erro: 'Falha ao consultar a PokéAPI. Tente novamente.' }
  }

  const { error } = await ctx.supabase.from('pokemon_catalog').upsert(
    linhas.map((l) => ({
      pokemon_id: l.id,
      rarity: l.rarity,
      catch_difficulty: l.difficulty,
    })),
    { onConflict: 'pokemon_id' }
  )
  if (error) return { erro: error.message }

  revalidatePath('/admin/catalogo')
  return { ok: true, linhas }
}

/* --------------------------------- Ginásios -------------------------------- */

function validarTreinadores(texto) {
  let dados
  try {
    dados = JSON.parse(String(texto ?? ''))
  } catch {
    return { erro: 'JSON inválido: confira vírgulas, aspas e colchetes.' }
  }

  if (!Array.isArray(dados) || dados.length < 1 || dados.length > 10) {
    return { erro: 'Os treinadores devem ser uma lista com 1 a 10 itens.' }
  }

  const normalizados = []
  for (let i = 0; i < dados.length; i++) {
    const t = dados[i]
    const rotulo = `Treinador ${i + 1}`
    const nome = String(t?.name ?? '').trim()
    if (!nome || nome.length > 40) return { erro: `${rotulo}: nome de 1 a 40 caracteres.` }
    if (t.role !== undefined && t.role !== 'leader') {
      return { erro: `${rotulo}: "role" só pode ser "leader" (ou ficar ausente).` }
    }
    if (
      !Array.isArray(t.pokemon) ||
      t.pokemon.length < 1 ||
      t.pokemon.length > 6 ||
      t.pokemon.some((id) => !Number.isInteger(id) || id < 1 || id > TOTAL_POKEMON)
    ) {
      return { erro: `${rotulo}: "pokemon" deve ter de 1 a 6 ids entre 1 e ${TOTAL_POKEMON}.` }
    }
    normalizados.push(
      t.role === 'leader'
        ? { name: nome, role: 'leader', pokemon: t.pokemon }
        : { name: nome, pokemon: t.pokemon }
    )
  }

  const lideres = normalizados.filter((t) => t.role === 'leader')
  if (lideres.length !== 1 || normalizados[normalizados.length - 1].role !== 'leader') {
    return { erro: 'Deve haver exatamente 1 líder ("role": "leader"), e ele precisa ser o último.' }
  }
  return { treinadores: normalizados }
}

export async function salvarGinasio(id, dados) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const gid = inteiro(id, 1, 99)
  if (gid === null) return { erro: 'Ginásio inválido.' }

  const nome = String(dados?.name ?? '').trim()
  const tipo = String(dados?.type ?? '').trim()
  const insignia = String(dados?.badge_name ?? '').trim()
  if (!nome || nome.length > 60) return { erro: 'Nome de 1 a 60 caracteres.' }
  if (!tipo || tipo.length > 30) return { erro: 'Tipo de 1 a 30 caracteres.' }
  if (insignia.length > 60) return { erro: 'Nome da insígnia com até 60 caracteres.' }

  const cfg = await getConfig()
  const sinergia = inteiro(dados?.synergy_required, 0, cfg.synergy_max)
  if (sinergia === null) {
    return { erro: `Sinergia exigida: inteiro de 0 a ${cfg.synergy_max} (synergy_max).` }
  }

  const validacao = validarTreinadores(dados?.trainersJson)
  if (validacao.erro) return { erro: validacao.erro }

  const { data, error } = await ctx.supabase
    .from('gyms')
    .update({
      name: nome,
      type: tipo,
      badge_name: insignia,
      synergy_required: sinergia,
      trainers: validacao.treinadores,
    })
    .eq('id', gid)
    .select('id')
  if (error) return { erro: error.message }
  if (!data?.length) return { erro: 'Ginásio não encontrado ou sem permissão.' }

  revalidatePath('/admin/ginasios')
  revalidatePath('/ginasios')
  return { ok: true }
}

/* ---------------------------- Ferramentas de teste ---------------------------- */

export async function darDinheiro(quantidade) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const q = inteiro(quantidade, 1, 1_000_000)
  if (q === null) return { erro: 'Quantidade inválida (1 a 1.000.000).' }

  const { data: perfil } = await ctx.supabase
    .from('profiles')
    .select('money')
    .eq('id', ctx.user.id)
    .single()
  if (!perfil) return { erro: 'Perfil não encontrado.' }

  const novo = Math.min(2_000_000_000, perfil.money + q)
  const { error } = await ctx.supabase
    .from('profiles')
    .update({ money: novo })
    .eq('id', ctx.user.id)
  if (error) return { erro: error.message }

  revalidatePath('/admin/testes')
  return { ok: true }
}

export async function definirSinergia(valor, timeId = 'todos') {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const cfg = await getConfig()
  const v = inteiro(valor, 0, cfg.synergy_max)
  if (v === null) return { erro: `Sinergia deve ser de 0 a ${cfg.synergy_max}.` }

  let consulta = ctx.supabase
    .from('teams')
    .update({ synergy_points: v })
    .eq('user_id', ctx.user.id)
  if (timeId !== 'todos') consulta = consulta.eq('id', String(timeId))

  const { data, error } = await consulta.select('id')
  if (error) return { erro: error.message }
  if (!data?.length) return { erro: 'Nenhum time foi atualizado. Você tem algum time?' }

  revalidatePath('/', 'layout')
  return { ok: true, atualizados: data.length }
}

export async function definirNivel(ownedId, nivel) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const cfg = await getConfig()
  const n = inteiro(nivel, 1, cfg.max_level)
  if (n === null) return { erro: `Nível deve ser de 1 a ${cfg.max_level}.` }

  const { data, error } = await ctx.supabase
    .from('owned_pokemon')
    .update({ level: n, xp: 0 })
    .eq('id', String(ownedId))
    .eq('user_id', ctx.user.id)
    .select('id')
  if (error) return { erro: error.message }
  if (!data?.length) return { erro: 'Pokémon não encontrado.' }

  revalidatePath('/admin/testes')
  revalidatePath('/meus-pokemon')
  return { ok: true }
}

// alvo: 'todos' ou o id (1-151) de uma espécie.
export async function liberarPokemon(alvo) {
  const ctx = await admin()
  if (!ctx) return NEGADO
  const { supabase, user } = ctx

  const cfg = await getConfig()
  const nivel = cfg.starter_level

  if (alvo === 'todos') {
    const { data: donos } = await supabase
      .from('owned_pokemon')
      .select('pokemon_id')
      .eq('user_id', user.id)
    const tem = new Set((donos ?? []).map((d) => d.pokemon_id))
    const todos = Array.from({ length: TOTAL_POKEMON }, (_, i) => i + 1)
    const faltam = todos.filter((id) => !tem.has(id))

    if (faltam.length > 0) {
      let habilidades
      try {
        habilidades = await emLotes(faltam, 20, async (id) => {
          const p = await buscarCache(`${API}/pokemon/${id}`)
          const a = p.abilities.find((x) => !x.is_hidden) ?? p.abilities[0]
          return nomeBonito(a.ability.name)
        })
      } catch {
        return { erro: 'Falha ao consultar a PokéAPI. Tente novamente.' }
      }

      const { error } = await supabase.from('owned_pokemon').insert(
        faltam.map((id, i) => ({
          user_id: user.id,
          pokemon_id: id,
          level: nivel,
          xp: 0,
          ability: habilidades[i],
          moves: [],
        }))
      )
      if (error) return { erro: error.message }
    }

    const { error: erroDex } = await supabase.from('pokedex_entries').upsert(
      todos.map((id) => ({ user_id: user.id, pokemon_id: id })),
      { onConflict: 'user_id,pokemon_id', ignoreDuplicates: true }
    )
    if (erroDex) return { erro: erroDex.message }
  } else {
    const id = inteiro(alvo, 1, TOTAL_POKEMON)
    if (id === null) return { erro: 'Pokémon inválido.' }

    const dados = await obterPokemonCompleto(id)
    if (!dados) return { erro: 'Não foi possível consultar a PokéAPI.' }
    const habilidade =
      (dados.habilidades.find((h) => !h.oculta) ?? dados.habilidades[0])?.nome ?? null

    const { error } = await supabase.from('owned_pokemon').insert({
      user_id: user.id,
      pokemon_id: id,
      level: nivel,
      xp: 0,
      ability: habilidade,
      moves: golpesPadrao(dados.golpes, nivel),
    })
    if (error) return { erro: error.message }

    const { error: erroDex } = await registrarNaPokedex(supabase, user.id, [id])
    if (erroDex) return { erro: erroDex.message }
  }

  revalidatePath('/', 'layout')
  return { ok: true }
}

// Registra as formas anteriores de todos os Pokémon que o admin já tem (não cria Pokémon).
export async function sincronizarPokedex() {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const { data, error } = await ctx.supabase
    .from('owned_pokemon')
    .select('pokemon_id')
    .eq('user_id', ctx.user.id)
  if (error) return { erro: error.message }

  const ids = [...new Set((data ?? []).map((d) => d.pokemon_id))]
  if (ids.length > 0) {
    const { error: erroDex } = await registrarNaPokedex(ctx.supabase, ctx.user.id, ids)
    if (erroDex) return { erro: erroDex.message }
  }

  revalidatePath('/', 'layout')
  return { ok: true }
}

// alvo: 'todas' ou o id de um ginásio (kind = 'gym').
export async function darInsignias(alvo) {
  const ctx = await admin()
  if (!ctx) return NEGADO

  const { data: ginasios, error: erroLeitura } = await ctx.supabase
    .from('gyms')
    .select('id')
    .eq('kind', 'gym')
  if (erroLeitura) return { erro: erroLeitura.message }

  let ids = (ginasios ?? []).map((g) => g.id)
  if (alvo !== 'todas') {
    const id = Number(alvo)
    if (!ids.includes(id)) return { erro: 'Ginásio inválido.' }
    ids = [id]
  }

  const { error } = await ctx.supabase.from('user_badges').upsert(
    ids.map((gym_id) => ({ user_id: ctx.user.id, gym_id })),
    { onConflict: 'user_id,gym_id', ignoreDuplicates: true }
  )
  if (error) return { erro: error.message }

  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function resetarProgresso(confirmacao) {
  const ctx = await admin()
  if (!ctx) return NEGADO
  if (confirmacao !== 'RESETAR') return { erro: 'Digite RESETAR para confirmar.' }

  const { supabase, user } = ctx

  const { data: times } = await supabase.from('teams').select('id').eq('user_id', user.id)
  const idsTimes = (times ?? []).map((t) => t.id)

  // Ordem importa por causa das chaves estrangeiras.
  const passos = [
    () => supabase.from('battles').delete().eq('user_id', user.id),
    () => supabase.from('runs').delete().eq('user_id', user.id),
    () =>
      idsTimes.length > 0
        ? supabase.from('team_members').delete().in('team_id', idsTimes)
        : { error: null },
    () => supabase.from('teams').delete().eq('user_id', user.id),
    () => supabase.from('owned_pokemon').delete().eq('user_id', user.id),
    () => supabase.from('pokedex_entries').delete().eq('user_id', user.id),
    () => supabase.from('inventory').delete().eq('user_id', user.id),
    () => supabase.from('user_badges').delete().eq('user_id', user.id),
    () => supabase.from('user_tms').delete().eq('user_id', user.id),
    () => supabase.from('user_tutors').delete().eq('user_id', user.id),
    () =>
      supabase.from('profiles').update({ money: 0, synergy_points: 0 }).eq('id', user.id),
  ]

  for (const passo of passos) {
    const { error } = await passo()
    if (error) return { erro: `Erro ao resetar: ${error.message}` }
  }

  revalidatePath('/', 'layout')
  redirect('/iniciar')
}