'use server'

import { revalidatePath } from 'next/cache'
import { getUsuario } from '@/lib/auth'
import { simularTroca, simularTurno } from '@/lib/batalha'
import { getConfig, getItensPorChave } from '@/lib/config'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'
import {
  aplicarRecompensas,
  calcularRecompensas,
  golpeEsforco,
  limitar,
  montarLuta,
  montarLutaTreinador,
  montarTimeJogador,
  resumoRun,
} from '@/lib/runs'
import { golpesEquipados, resumirGolpe } from '@/lib/golpes'
import { prepararFim } from '@/lib/fimRun'
import { eventoLendarioElegivel } from '@/lib/elite'
import { TOTAL_POKEMON } from '@/lib/pokemon'
import { golpesDeTmPossuidos, tmsDoJogador } from '@/lib/tms'
import { statusDe } from '@/lib/status'

const MAX_GOLPES = 4

const SESSAO_EXPIRADA = 'Sessão expirada. Entre novamente.'

// Golpe Struggle (PokéAPI). Se a consulta falhar, a regra do impasse fica desligada.
async function carregarEsforco() {
  try {
    return await golpeEsforco()
  } catch {
    return null
  }
}

function respostaOk(run) {
  return { ok: true, estado: run.state, run: resumoRun(run) }
}

async function carregarRun(runId) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: SESSAO_EXPIRADA }
  const { data: run, error } = await supabase
    .from('runs')
    .select('*')
    .eq('id', runId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (error || !run) return { erro: 'Run não encontrada.' }
  return { supabase, user, run }
}

// Confere status 'active', fase e versão. Retorna null se estiver tudo certo.
function validar(run, versao, fases) {
  const estado = run.state
  const sync = { estado, run: resumoRun(run) }
  if (run.status !== 'active' || !fases.includes(estado?.fase)) {
    return { erro: 'Ação indisponível neste momento.', ...sync }
  }
  if (estado.versao !== versao) {
    return { erro: 'A tela estava desatualizada e foi sincronizada. Tente novamente.', ...sync }
  }
  return null
}

// Grava só se a versão do estado ainda for a que lemos (evita turno/XP em dobro).
async function salvarRun(supabase, userId, run, campos) {
  const { data, error } = await supabase
    .from('runs')
    .update(campos)
    .eq('id', run.id)
    .eq('user_id', userId)
    .eq('state->>versao', String(run.state.versao))
    .select('*')
  if (error) return { erro: `Erro ao salvar a run: ${error.message}` }
  if (!data?.length) return { conflito: true }
  return { run: data[0] }
}

async function respostaConflito(supabase, userId, runId) {
  const { data } = await supabase
    .from('runs')
    .select('*')
    .eq('id', runId)
    .eq('user_id', userId)
    .maybeSingle()
  return {
    erro: 'A run foi alterada em outro lugar. A tela foi sincronizada, tente novamente.',
    ...(data ? { estado: data.state, run: resumoRun(data) } : {}),
  }
}

async function registrarLuta(supabase, userId, run, resultado, turnos) {
  const { error } = await supabase.from('battles').insert({
    user_id: userId,
    team_id: run.team_id,
    result: resultado,
    turns: turnos,
    run_id: run.id,
    npc_index: run.npc_index,
  })
  if (error) console.error('Erro ao registrar a luta:', error.message)
}

/* -------------------------------- Iniciar run -------------------------------- */

export async function iniciarRun(timeId, chaveDoce) {
  const { supabase, user } = await getUsuario()
  if (!user) return { erro: SESSAO_EXPIRADA }

  const { data: existente } = await supabase
    .from('runs')
    .select('id')
    .eq('user_id', user.id)
    .in('status', ['active', 'capture'])
    .limit(1)
  if (existente?.length) return { erro: 'Você já tem uma run em andamento.' }

  const { data: time } = await supabase
    .from('teams')
    .select('id, synergy_points')
    .eq('id', timeId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!time) return { erro: 'Time não encontrado.' }

  const { data: membros } = await supabase
    .from('team_members')
    .select('owned_pokemon_id, position')
    .eq('team_id', time.id)
    .order('position', { ascending: true })
  if (!membros?.length) return { erro: 'O time está vazio. Adicione Pokémon antes de iniciar.' }
  const ids = membros.map((m) => m.owned_pokemon_id)

  // Doce opcional: precisa existir como 'candy' e estar no inventário.
  let doce = null
  if (chaveDoce) {
    const itens = await getItensPorChave()
    if (itens[chaveDoce]?.kind !== 'candy') return { erro: 'Doce inválido.' }
    const { data: inv } = await supabase
      .from('inventory')
      .select('quantity')
      .eq('user_id', user.id)
      .eq('item_key', chaveDoce)
      .maybeSingle()
    if (!inv || inv.quantity < 1) return { erro: 'Você não tem esse doce.' }
    doce = { chave: chaveDoce, quantidade: inv.quantity }
  }

  let runCriada
  try {
    const cfg = await getConfig()
    const jogador = await montarTimeJogador(supabase, user.id, ids)
    const maior = Math.max(...jogador.map((p) => p.nivel))
    const nivelBase = limitar(Math.round(maior + cfg.npc_level_offset), 1, cfg.max_level)
    const totalNpcs = Math.max(1, Math.round(cfg.npcs_per_run))

    // Evento lendário: todas as insígnias + sinergia máxima do time, e o sorteio de legendary_event_chance %.
    const elegivel = await eventoLendarioElegivel(supabase, user.id, time.synergy_points, cfg)
    const evento = elegivel && Math.random() * 100 < Number(cfg.legendary_event_chance ?? 0)

    const luta = await montarLuta({
      supabase,
      userId: user.id,
      jogador,
      indiceNpc: 0,
      totalNpcs,
      nivelBase,
      cfg,
      eventoLendario: evento,
    })

    const estado = {
      versao: 0,
      membros: ids,
      tamanhoTime: ids.length,
      npcsVencidos: 0,
      pendentes: [],
      premio: null,
      ...luta,
    }

    const { data, error } = await supabase
      .from('runs')
      .insert({
        user_id: user.id,
        team_id: time.id,
        kind: 'normal',
        gym_id: null,
        status: 'active',
        npc_index: 0,
        total_npcs: totalNpcs,
        base_level: nivelBase,
        candy_key: doce?.chave ?? null,
        legendary_event: evento,
        xp_earned: 0,
        money_earned: 0,
        defeated: [],
        state: estado,
      })
      .select('id')
      .single()
    if (error) return { erro: `Erro ao criar a run: ${error.message}` }
    runCriada = data
  } catch (e) {
    return { erro: e.message || 'Não foi possível iniciar a run.' }
  }

  // Consome o doce (com checagem da quantidade lida, para evitar uso duplo).
  if (doce) {
    const { data: consumido } = await supabase
      .from('inventory')
      .update({ quantity: doce.quantidade - 1 })
      .eq('user_id', user.id)
      .eq('item_key', doce.chave)
      .eq('quantity', doce.quantidade)
      .select('item_key')
    if (!consumido?.length) {
      await supabase.from('runs').delete().eq('id', runCriada.id)
      return { erro: 'Não foi possível consumir o doce. Tente novamente.' }
    }
  }

  revalidatePath('/run')
  return { ok: true }
}

/* ---------------------------------- Turno ---------------------------------- */

export async function executarTurno(runId, versao, chaveGolpe) {
  const ctx = await carregarRun(runId)
  if (ctx.erro) return ctx
  const { supabase, user, run } = ctx

  const bloqueio = validar(run, versao, ['luta'])
  if (bloqueio) return bloqueio
  const sync = { estado: run.state, run: resumoRun(run) }

  const cfgBatalha = await getConfig()
  const esforco = await carregarEsforco()
  const turno = simularTurno(run.state, String(chaveGolpe), {
    chanceMelhor: cfgBatalha.npc_best_move_chance,
    esforco,
    status: statusDe(cfgBatalha),
  })
  if (turno.erro) return { erro: turno.erro, ...sync }

  const novo = turno.estado
  novo.versao = run.state.versao + 1
  const defeated = [
    ...(run.defeated ?? []),
    ...turno.derrotados.map((d) => ({ ...d, capturado: false })),
  ]

  // Luta continua.
  if (!turno.resultado) {
    const salvo = await salvarRun(supabase, user.id, run, { state: novo, defeated })
    if (salvo.erro) return { erro: salvo.erro, ...sync }
    if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)
    return respostaOk(salvo.run)
  }

  // Derrota: a run termina e vai para a captura.
  if (turno.resultado === 'derrota') {
    novo.fase = 'fim'
    novo.premio = null
    const fim = await prepararFim(supabase, user.id, run, novo, false)
    novo.fimInfo = fim.info
    const salvo = await salvarRun(supabase, user.id, run, {
      state: novo,
      defeated,
      status: 'capture',
      result: 'loss',
    })
    if (salvo.erro) return { erro: salvo.erro, ...sync }
    if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)
    await fim.gravar()
    await registrarLuta(supabase, user.id, run, 'loss', novo.turno)
    return respostaOk(salvo.run)
  }

  // Vitória sobre o NPC: calcula, salva a run (trava de versão) e só então grava as recompensas.
  let calc
  try {
    const cfg = await getConfig()
    calc = await calcularRecompensas({ supabase, userId: user.id, run, estado: novo, cfg })
  } catch (e) {
    return { erro: e.message || 'Falha ao calcular as recompensas.', ...sync }
  }

  const ultimo = run.npc_index >= run.total_npcs - 1
  novo.npcsVencidos = (novo.npcsVencidos ?? 0) + 1
  novo.premio = calc.premio
  novo.pendentes = calc.pendentes
  novo.golpesPendentes = calc.golpesPendentes
  novo.fase = ultimo ? 'fim' : 'entre'
  let fim = null
  if (ultimo) {
    fim = await prepararFim(supabase, user.id, run, novo, true)
    novo.fimInfo = fim.info
  }

  const campos = {
    state: novo,
    defeated,
    xp_earned: run.xp_earned + calc.premio.xp,
    money_earned: run.money_earned + calc.premio.dinheiro,
  }
  if (ultimo) {
    campos.status = 'capture'
    campos.result = 'win'
  }

  const salvo = await salvarRun(supabase, user.id, run, campos)
  if (salvo.erro) return { erro: salvo.erro, ...sync }
  if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)

  if (fim) await fim.gravar()
  const aplicado = await aplicarRecompensas(supabase, user.id, calc)
  await registrarLuta(supabase, user.id, run, 'win', novo.turno)
  revalidatePath('/meus-pokemon')

  const resposta = respostaOk(salvo.run)
  if (aplicado.erro) {
    resposta.erro = `Luta concluída, mas houve erro ao gravar as recompensas: ${aplicado.erro}`
  }
  return resposta
}

/* ---------------------------------- Troca ---------------------------------- */

// Troca o Pokémon em campo (só durante a luta). Gasta o turno: o inimigo ataca quem entra.
export async function trocarPokemon(runId, versao, indice) {
  const ctx = await carregarRun(runId)
  if (ctx.erro) return ctx
  const { supabase, user, run } = ctx

  const bloqueio = validar(run, versao, ['luta'])
  if (bloqueio) return bloqueio
  const sync = { estado: run.state, run: resumoRun(run) }

  const cfgBatalha = await getConfig()
  const esforco = await carregarEsforco()
  const troca = simularTroca(run.state, indice, {
    chanceMelhor: cfgBatalha.npc_best_move_chance,
    esforco,
    status: statusDe(cfgBatalha),
  })
  if (troca.erro) return { erro: troca.erro, ...sync }

  const novo = troca.estado
  novo.versao = run.state.versao + 1

  // Luta continua.
  if (!troca.resultado) {
    const salvo = await salvarRun(supabase, user.id, run, { state: novo })
    if (salvo.erro) return { erro: salvo.erro, ...sync }
    if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)
    return respostaOk(salvo.run)
  }

  // Derrota (o último Pokémon vivo caiu ao entrar): a run vai para a captura.
  novo.fase = 'fim'
  novo.premio = null
  const fim = await prepararFim(supabase, user.id, run, novo, false)
  novo.fimInfo = fim.info
  const salvo = await salvarRun(supabase, user.id, run, {
    state: novo,
    status: 'capture',
    result: 'loss',
  })
  if (salvo.erro) return { erro: salvo.erro, ...sync }
  if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)
  await fim.gravar()
  await registrarLuta(supabase, user.id, run, 'loss', novo.turno)
  return respostaOk(salvo.run)
}

/* ------------------------------- Próximo NPC ------------------------------- */

export async function proximoNpc(runId, versao) {
  const ctx = await carregarRun(runId)
  if (ctx.erro) return ctx
  const { supabase, user, run } = ctx

  const bloqueio = validar(run, versao, ['entre'])
  if (bloqueio) return bloqueio
  const sync = { estado: run.state, run: resumoRun(run) }

  if ((run.state.pendentes ?? []).length > 0) {
    return { erro: 'Resolva as evoluções pendentes antes de continuar.', ...sync }
  }

  if ((run.state.golpesPendentes ?? []).length > 0) {
    return { erro: 'Resolva os golpes novos antes de continuar.', ...sync }
  }

  let luta
  const indice = run.npc_index + 1
  try {
    const cfg = await getConfig()
    const jogador = await montarTimeJogador(supabase, user.id, run.state.membros)

    if (run.kind !== 'normal') {
      const treinador = run.state.treinadores?.[indice]
      if (!treinador) throw new Error('Treinador não encontrado neste ginásio.')
      luta = await montarLutaTreinador({ jogador, treinador, nivel: run.base_level })
    } else {
      luta = await montarLuta({
        supabase,
        userId: user.id,
        jogador,
        indiceNpc: indice,
        totalNpcs: run.total_npcs,
        nivelBase: run.base_level,
        cfg,
        eventoLendario: run.legendary_event,
      })
    }
  } catch (e) {
    return { erro: e.message || 'Não foi possível preparar a próxima luta.', ...sync }
  }

  const novo = {
    ...run.state,
    ...luta,
    versao: run.state.versao + 1,
    premio: null,
    passos: [],
    animar: false,
  }
  const salvo = await salvarRun(supabase, user.id, run, { state: novo, npc_index: indice })
  if (salvo.erro) return { erro: salvo.erro, ...sync }
  if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)
  return respostaOk(salvo.run)
}

/* -------------------------------- Evolução -------------------------------- */

export async function escolherEvolucao(runId, versao, ownedId, especieId) {
  const ctx = await carregarRun(runId)
  if (ctx.erro) return ctx
  const { supabase, user, run } = ctx
  const estado = run.state
  const sync = { estado, run: resumoRun(run) }

  if (!['active', 'capture'].includes(run.status)) {
    return { erro: 'Ação indisponível neste momento.', ...sync }
  }
  if (estado.versao !== versao) {
    return { erro: 'A tela estava desatualizada e foi sincronizada. Tente novamente.', ...sync }
  }

  const pendente = (estado.pendentes ?? []).find((p) => String(p.ownedId) === String(ownedId))
  const opcao = pendente?.opcoes.find((o) => o.id === Number(especieId))
  if (!opcao) return { erro: 'Evolução inválida.', ...sync }

  const dados = await obterPokemonCompleto(opcao.id)
  if (!dados) return { erro: 'Não foi possível consultar a PokéAPI. Tente de novo.', ...sync }

  const { data: dono } = await supabase
    .from('owned_pokemon')
    .select('id, ability')
    .eq('id', pendente.ownedId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!dono) return { erro: 'Pokémon não encontrado.', ...sync }

  const habilidade = dados.habilidades.some((h) => h.nome === dono.ability)
    ? dono.ability
    : ((dados.habilidades.find((h) => !h.oculta) ?? dados.habilidades[0])?.nome ?? null)

  const novo = {
    ...estado,
    versao: estado.versao + 1,
    pendentes: estado.pendentes.filter((p) => p !== pendente && String(p.ownedId) !== String(ownedId)),
  }
  if (novo.premio) {
    novo.premio = {
      ...novo.premio,
      eventos: [...novo.premio.eventos, `${pendente.nome} evoluiu para ${dados.nome}!`],
    }
  }

  const salvo = await salvarRun(supabase, user.id, run, { state: novo })
  if (salvo.erro) return { erro: salvo.erro, ...sync }
  if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)

  const { error } = await supabase
    .from('owned_pokemon')
    .update({ pokemon_id: dados.id, ability: habilidade })
    .eq('id', dono.id)
    .eq('user_id', user.id)
  if (error) return { ...respostaOk(salvo.run), erro: `Erro ao evoluir: ${error.message}` }

  await supabase
    .from('pokedex_entries')
    .upsert(
      { user_id: user.id, pokemon_id: dados.id },
      { onConflict: 'user_id,pokemon_id', ignoreDuplicates: true }
    )

  revalidatePath('/meus-pokemon')
  return respostaOk(salvo.run)
}

/* ------------------------------ Aprender golpe ------------------------------ */

// decisao: 'equipar' (há vaga), 'substituir' (troca chaveSubstituida) ou 'ignorar'.
export async function escolherGolpe(runId, versao, ownedId, chaveNova, decisao, chaveSubstituida = null) {
  const ctx = await carregarRun(runId)
  if (ctx.erro) return ctx
  const { supabase, user, run } = ctx
  const estado = run.state
  const sync = { estado, run: resumoRun(run) }

  if (!['active', 'capture'].includes(run.status)) {
    return { erro: 'Ação indisponível neste momento.', ...sync }
  }
  if (estado.versao !== versao) {
    return { erro: 'A tela estava desatualizada e foi sincronizada. Tente novamente.', ...sync }
  }
  if (!['equipar', 'substituir', 'ignorar'].includes(decisao)) {
    return { erro: 'Decisão inválida.', ...sync }
  }

  const lista = estado.golpesPendentes ?? []
  const mesmo = (p) => String(p.ownedId) === String(ownedId) && p.golpe.chave === String(chaveNova)
  const pendente = lista.find(mesmo)
  if (!pendente) return { erro: 'Golpe inválido.', ...sync }

  const { data: dono } = await supabase
    .from('owned_pokemon')
    .select('id, pokemon_id, level, moves')
    .eq('id', pendente.ownedId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!dono) return { erro: 'Pokémon não encontrado.', ...sync }

  const dados = await obterPokemonCompleto(dono.pokemon_id)
  if (!dados) return { erro: 'Não foi possível consultar a PokéAPI. Tente de novo.', ...sync }

  const extras = golpesDeTmPossuidos(dados.tms, await tmsDoJogador(supabase, user.id))

  const chaves = golpesEquipados(dados.golpes, dono.level, dono.moves, extras).map((g) => g.chave)
  const novaChave = pendente.golpe.chave
  // Sem golpes escolhidos (padrão automático) ou já equipado: nada a gravar.
  const alterar = decisao !== 'ignorar' && chaves.length > 0 && !chaves.includes(novaChave)

  let novasChaves = chaves
  if (alterar && decisao === 'equipar') {
    if (chaves.length >= MAX_GOLPES) {
      return { erro: 'Ele já tem 4 golpes. Escolha qual esquecer.', ...sync }
    }
    novasChaves = [...chaves, novaChave]
  } else if (alterar) {
    if (!chaves.includes(String(chaveSubstituida))) {
      return { erro: 'Escolha um dos golpes atuais para substituir.', ...sync }
    }
    novasChaves = chaves.map((c) => (c === String(chaveSubstituida) ? novaChave : c))
  }

  const atuaisNovos = golpesEquipados(dados.golpes, dono.level, novasChaves, extras).map(resumirGolpe)
  const novo = {
    ...estado,
    versao: estado.versao + 1,
    golpesPendentes: lista
      .filter((p) => !mesmo(p))
      .map((p) => (String(p.ownedId) === String(ownedId) ? { ...p, atuais: atuaisNovos } : p)),
  }
  if (alterar && novo.premio) {
    novo.premio = {
      ...novo.premio,
      eventos: [...novo.premio.eventos, `${pendente.nome} aprendeu ${pendente.golpe.nome}!`],
    }
  }

  const salvo = await salvarRun(supabase, user.id, run, { state: novo })
  if (salvo.erro) return { erro: salvo.erro, ...sync }
  if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)

  if (alterar) {
    const { error } = await supabase
      .from('owned_pokemon')
      .update({ moves: novasChaves })
      .eq('id', dono.id)
      .eq('user_id', user.id)
    if (error) return { ...respostaOk(salvo.run), erro: `Erro ao salvar o golpe: ${error.message}` }
    revalidatePath('/meus-pokemon')
  }

  return respostaOk(salvo.run)
}

/* ------------------------------ Desistir / Fim ------------------------------ */

// Encerra a run em andamento como derrota (mantém XP e dinheiro já ganhos).
export async function desistirRun(runId, versao) {
  const ctx = await carregarRun(runId)
  if (ctx.erro) return ctx
  const { supabase, user, run } = ctx

  const bloqueio = validar(run, versao, ['luta', 'entre'])
  if (bloqueio) return bloqueio
  const sync = { estado: run.state, run: resumoRun(run) }

  const novo = {
    ...run.state,
    versao: run.state.versao + 1,
    fase: 'fim',
    premio: null,
    log: ['Você desistiu da run.'],
  }
  const fim = await prepararFim(supabase, user.id, run, novo, false)
  novo.fimInfo = fim.info

  const salvo = await salvarRun(supabase, user.id, run, {
    state: novo,
    status: 'capture',
    result: 'loss',
  })
  if (salvo.erro) return { erro: salvo.erro, ...sync }
  if (salvo.conflito) return respostaConflito(supabase, user.id, run.id)
  await fim.gravar()
  return respostaOk(salvo.run)
}

// Encerra de vez uma run em 'capture' (sem capturar ou depois de capturar).
export async function finalizarRun(runId) {
  const ctx = await carregarRun(runId)
  if (ctx.erro) return ctx
  const { supabase, user, run } = ctx

  if (run.status !== 'capture') return { erro: 'Esta run não está aguardando captura.' }

  const { data, error } = await supabase
    .from('runs')
    .update({ status: 'finished', finished_at: new Date().toISOString() })
    .eq('id', run.id)
    .eq('user_id', user.id)
    .eq('status', 'capture')
    .select('id')
  if (error) return { erro: error.message }
  if (!data?.length) return { erro: 'Esta run já foi encerrada.' }

  // Com os 151 na Pokédex, o cliente mostra a tela de "Jogo zerado".
  const { count } = await supabase
    .from('pokedex_entries')
    .select('pokemon_id', { count: 'exact', head: true })
    .eq('user_id', user.id)

  revalidatePath('/run')
  return { ok: true, zerado: (count ?? 0) >= TOTAL_POKEMON }
}