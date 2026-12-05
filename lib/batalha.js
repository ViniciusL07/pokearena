import { eficacia } from '@/lib/tabelaTipos'
import { FRASE_STATUS, IMUNE_A_STATUS, ROTULO_STATUS, statusDe } from '@/lib/status'

// Trava técnica contra lutas infinitas (não é um número do jogo).
const LIMITE_TURNOS = 300

// stats: [{ chave, valor }] da PokéAPI.
export function calcularStats(stats, nivel) {
  const base = Object.fromEntries(stats.map((s) => [s.chave, s.valor]))
  const comum = (b) => Math.floor((2 * b * nivel) / 100) + 5
  return {
    hp: Math.floor((2 * base.hp * nivel) / 100) + nivel + 10,
    atk: comum(base.attack),
    def: comum(base.defense),
    spa: comum(base['special-attack']),
    spd: comum(base['special-defense']),
    spe: comum(base.speed),
  }
}

// Struggle não tem tipo: sem STAB e sem vantagem, resistência ou imunidade.
function semTipo(golpe) {
  return golpe.chave === 'struggle'
}

// sorteio: número entre 0 e 1 (vira o fator aleatório 0,85 a 1).
// st (opcional, de statusDe): a queimadura reduz o ataque físico.
export function calcularDano(atacante, defensor, golpe, sorteio, st = null) {
  const fisico = golpe.categoria === 'physical'
  let atk = fisico ? atacante.atk : atacante.spa
  if (fisico && st && atacante.status === 'burn') atk = atk * st.queimaduraAtaque
  const def = fisico ? defensor.def : defensor.spd
  const base = (((2 * atacante.nivel) / 5 + 2) * golpe.poder * atk) / def / 50 + 2
  const stab = !semTipo(golpe) && atacante.tipos.includes(golpe.tipo) ? 1.5 : 1
  const mult = semTipo(golpe) ? 1 : eficacia(golpe.tipo, defensor.tipos)
  if (mult === 0) return { dano: 0, mult }
  const dano = Math.max(1, Math.floor(base * stab * mult * (0.85 + 0.15 * sorteio)))
  return { dano, mult }
}

// Golpe que não adianta nada contra o alvo (imunidade total ou Dream Eater sem sono).
function inutil(g, alvo) {
  if (g.poder == null) return false // golpe de status sempre "pode" funcionar
  if (g.exigeSono && alvo.status !== 'sleep') return true
  return !semTipo(g) && eficacia(g.tipo, alvo.tipos) === 0
}

// Impasse: nenhum golpe de nenhum dos dois consegue causar dano ao outro.
export function impasse(a, b) {
  return a.golpes.every((g) => inutil(g, b)) && b.golpes.every((g) => inutil(g, a))
}

function sortearInt(min, max, rng) {
  const a = Math.max(1, Math.round(min))
  const b = Math.max(a, Math.round(max))
  return a + Math.floor(rng() * (b - a + 1))
}

// Quantos acertos o golpe faz neste uso (1 se não for de vários acertos).
function sortearAcertos(golpe, rng) {
  const a = golpe.acertos
  if (!a) return 1
  return sortearInt(a.min, a.max, rng)
}

function mediaAcertos(golpe) {
  const a = golpe.acertos
  return a ? (a.min + a.max) / 2 : 1
}

// Golpes de 2 turnos e de recarga "custam" 2 turnos na hora do NPC comparar golpes.
function turnosDoGolpe(golpe) {
  return golpe.carrega || golpe.recarga ? 2 : 1
}

function impedir(poke) {
  poke.carga = null
  poke.invulneravel = false
}

function limparEstadoDeGolpe(poke) {
  poke.carga = null
  poke.recarga = false
  poke.invulneravel = false
  poke.confuso = 0
}

function estaForcado(poke) {
  return Boolean(poke.recarga || poke.carga)
}

// Velocidade efetiva (a paralisia reduz).
function velocidade(poke, st) {
  return poke.status === 'paralysis' ? poke.spe * st.paralisiaVelocidade : poke.spe
}

// O que o Pokémon faz neste turno: recarregar, terminar o golpe carregado ou o golpe escolhido.
function decidirAcao(poke, escolhido) {
  if (poke.recarga) return { tipo: 'recarga' }
  if (poke.carga) {
    const g = poke.golpes.find((x) => x.chave === poke.carga)
    if (g) return { tipo: 'golpe', golpe: g }
  }
  return { tipo: 'golpe', golpe: escolhido ?? poke.golpes[0] }
}

function prioridadeDaAcao(acao) {
  return acao.tipo === 'recarga' ? 0 : Number(acao.golpe.prioridade ?? 0)
}

// Grava um "passo" para a tela animar: HP novo do Pokémon (A = atacante, D = defensor).
function registrar(ctx, quem, hp, log) {
  ctx.estado.passos.push({
    lado: quem === 'A' ? ctx.ladoA : ctx.ladoD,
    idx: quem === 'A' ? ctx.idxA : ctx.idxD,
    hp,
    logAte: log.length,
  })
}

// Tenta aplicar o status; devolve true se aplicou.
function aplicarStatus(alvo, nome, ailment, log, rng, st) {
  if (alvo.hp <= 0) return false
  if (ailment === 'confusion') {
    if ((alvo.confuso ?? 0) > 0) return false
    alvo.confuso = sortearInt(st.confusaoMin, st.confusaoMax, rng)
    log.push(`${nome} ficou confuso!`)
    return true
  }
  if (alvo.status) return false
  if ((IMUNE_A_STATUS[ailment] ?? []).some((t) => alvo.tipos.includes(t))) return false
  alvo.status = ailment
  if (ailment === 'sleep') alvo.sono = sortearInt(st.sonoMin, st.sonoMax, rng)
  log.push(`${nome} ${FRASE_STATUS[ailment]}`)
  return true
}

// Sono, congelamento, paralisia e confusão: devolve false se o Pokémon perdeu a vez.
function podeAgir(atq, nomeA, log, rng, ctx) {
  const st = ctx.st

  if (atq.status === 'sleep') {
    if ((atq.sono ?? 0) > 0) {
      atq.sono -= 1
      impedir(atq)
      log.push(`${nomeA} está dormindo.`)
      return false
    }
    atq.status = null
    log.push(`${nomeA} acordou!`)
  } else if (atq.status === 'freeze') {
    if (rng() * 100 < st.degelo) {
      atq.status = null
      log.push(`${nomeA} descongelou!`)
    } else {
      impedir(atq)
      log.push(`${nomeA} está congelado e não pode agir.`)
      return false
    }
  }

  if (atq.status === 'paralysis' && rng() * 100 < st.paralisiaFalha) {
    impedir(atq)
    log.push(`${nomeA} está paralisado e não consegue se mover!`)
    return false
  }

  if ((atq.confuso ?? 0) > 0) {
    atq.confuso -= 1
    if (atq.confuso === 0) {
      log.push(`${nomeA} saiu da confusão!`)
    } else {
      log.push(`${nomeA} está confuso!`)
      if (rng() * 100 < st.confusaoAuto) {
        const golpeConfuso = { chave: 'struggle', categoria: 'physical', tipo: 'normal', poder: st.confusaoPoder }
        const r = calcularDano(atq, atq, golpeConfuso, rng(), st)
        atq.hp = Math.max(0, atq.hp - r.dano)
        impedir(atq)
        log.push(`${nomeA} se machucou na confusão! (${r.dano} de dano)`)
        registrar(ctx, 'A', atq.hp, log)
        return false
      }
    }
  }
  return true
}

// atingido: o usuário já perdeu HP neste turno (para o Focus Punch).
function agir(atq, def, acao, nomeA, nomeD, log, rng, atingido, ctx) {
  const st = ctx.st

  if (acao.tipo === 'recarga') {
    atq.recarga = false
    log.push(`${nomeA} precisa recarregar e não pode agir.`)
    return
  }

  const golpe = acao.golpe

  if (!podeAgir(atq, nomeA, log, rng, ctx)) return

  if (golpe.falhaSeAtingido && atingido) {
    log.push(`${nomeA} usou ${golpe.nome}, mas perdeu a concentração!`)
    return
  }

  // Golpe de status puro (sem poder): tenta aplicar o status no alvo.
  if (golpe.poder == null) {
    log.push(`${nomeA} usou ${golpe.nome}!`)
    if (def.invulneravel) {
      log.push(`${nomeD} está fora de alcance!`)
    } else {
      const sorte = rng() * 100 < (golpe.ailmentChance || 100)
      const ok = golpe.ailment && sorte && aplicarStatus(def, nomeD, golpe.ailment, log, rng, st)
      if (!ok) log.push('Mas não teve efeito...')
    }
    return
  }

  // Golpe de 2 turnos: no primeiro turno só carrega.
  if (golpe.carrega && atq.carga !== golpe.chave) {
    atq.carga = golpe.chave
    atq.invulneravel = Boolean(golpe.invulneravel)
    log.push(
      golpe.invulneravel
        ? `${nomeA} começou a carregar ${golpe.nome} e ficou fora de alcance!`
        : `${nomeA} começou a carregar ${golpe.nome}!`
    )
    return
  }
  atq.carga = null
  atq.invulneravel = false

  // Dream Eater: só funciona contra alvo dormindo.
  if (golpe.exigeSono && def.status !== 'sleep') {
    log.push(`${nomeA} usou ${golpe.nome}, mas ${nomeD} não está dormindo!`)
    return
  }

  log.push(`${nomeA} usou ${golpe.nome}!`)

  const hpAntes = def.hp
  let feitos = 0

  if (def.invulneravel) {
    log.push(`${nomeD} está fora de alcance!`)
  } else {
    const total = sortearAcertos(golpe, rng)
    const efic = semTipo(golpe) ? 1 : eficacia(golpe.tipo, def.tipos)

    if (efic === 0) {
      log.push(`Não afeta ${nomeD}...`)
    } else {
      if (efic > 1) log.push('É super efetivo!')
      else if (efic < 1) log.push('Não foi muito efetivo...')

      for (let i = 0; i < total && def.hp > 0; i++) {
        const r = calcularDano(atq, def, golpe, rng(), st)
        def.hp = Math.max(0, def.hp - r.dano)
        feitos += 1
        log.push(
          total > 1
            ? `Acerto ${feitos}: ${nomeD} sofreu ${r.dano} de dano.`
            : `${nomeD} sofreu ${r.dano} de dano.`
        )
        registrar(ctx, 'D', def.hp, log)
      }
      if (feitos > 1) {
        log.push(`Acertou ${feitos} vezes!`)
        ctx.estado.animar = true
      }
    }
  }

  if (feitos > 0) {
    const removido = hpAntes - def.hp

    if (golpe.drenar > 0) {
      const cura = Math.max(1, Math.floor((removido * golpe.drenar) / 100))
      const antes = atq.hp
      atq.hp = Math.min(atq.hpMax, atq.hp + cura)
      if (atq.hp > antes) {
        log.push(`${nomeA} recuperou ${atq.hp - antes} de HP.`)
        registrar(ctx, 'A', atq.hp, log)
      }
    }

    if (golpe.recuo > 0) {
      const recuo = Math.max(1, Math.floor((removido * golpe.recuo) / 100))
      atq.hp = Math.max(0, atq.hp - recuo)
      log.push(`${nomeA} sofreu ${recuo} de dano de recuo.`)
      registrar(ctx, 'A', atq.hp, log)
    }

    if (golpe.recarga) {
      atq.recarga = true
      log.push(`${nomeA} precisa recarregar no próximo turno.`)
    }

    // Efeito secundário (ex.: Flamethrower queima, Thunder paralisa): chance vem da PokéAPI.
    if (
      golpe.ailment &&
      golpe.ailmentChance > 0 &&
      def.hp > 0 &&
      rng() * 100 < golpe.ailmentChance
    ) {
      aplicarStatus(def, nomeD, golpe.ailment, log, rng, st)
    }
  }

  if (golpe.autodestrui) {
    atq.hp = 0
    log.push(`${nomeA} se autodestruiu!`)
    registrar(ctx, 'A', 0, log)
  }
}

// O NPC prefere o golpe de maior dano esperado (meio do fator aleatório, média de acertos,
// dividido pelos turnos que o golpe gasta). Autodestruição só sai no sorteio aleatório
// (a não ser que seja o único golpe). Com (100 - chance)% escolhe um golpe qualquer.
function escolherGolpeNpc(atacante, defensor, chance, rng, st) {
  const golpes = atacante.golpes
  if (golpes.length === 0) return undefined
  if (rng() * 100 >= chance) return golpes[Math.floor(rng() * golpes.length)]

  const seguros = golpes.filter((g) => !g.autodestrui)
  const candidatos = seguros.length > 0 ? seguros : golpes

  let melhores = []
  let maior = -1
  for (const g of candidatos) {
    let esperado = 0
    if (g.poder != null && !(g.exigeSono && defensor.status !== 'sleep')) {
      const { dano } = calcularDano(atacante, defensor, g, 0.5, st)
      esperado = (dano * mediaAcertos(g)) / turnosDoGolpe(g)
    }
    if (esperado > maior) {
      maior = esperado
      melhores = [g]
    } else if (esperado === maior) {
      melhores.push(g)
    }
  }
  return melhores[Math.floor(rng() * melhores.length)]
}

// Fim do turno: queimadura e veneno tiram HP (% do HP máximo, vindo de game_config).
function efeitosFinais(estado, st, log, nomeJ, nomeI) {
  const lados = [
    { lado: 'j', idx: estado.ativoJ, p: estado.jogador[estado.ativoJ], nome: nomeJ },
    { lado: 'i', idx: estado.ativoI, p: estado.inimigo[estado.ativoI], nome: nomeI },
  ]
  for (const { lado, idx, p, nome } of lados) {
    if (p.hp <= 0) continue
    const pct = p.status === 'burn' ? st.queimaduraDano : p.status === 'poison' ? st.venenoDano : 0
    if (!pct) continue
    const dano = Math.max(1, Math.floor((p.hpMax * pct) / 100))
    p.hp = Math.max(0, p.hp - dano)
    log.push(`${nome} sofreu ${dano} de dano por ${ROTULO_STATUS[p.status]}.`)
    estado.passos.push({ lado, idx, hp: p.hp, logAte: log.length })
  }
}

// Fecha o turno: desmaios, próximo Pokémon (o primeiro vivo do time), vitória/derrota.
// Se os dois lados caem juntos no último Pokémon, conta como vitória do jogador.
function resolver(estado, nomeJ, nomeI, log) {
  const jogador = estado.jogador[estado.ativoJ]
  const inimigo = estado.inimigo[estado.ativoI]

  estado.turno += 1
  const derrotados = []
  let resultado = null

  if (inimigo.hp <= 0) {
    log.push(`${nomeI} desmaiou!`)
    derrotados.push({ pokemonId: inimigo.pokemonId, nivel: inimigo.nivel })
    if (estado.ativoI + 1 < estado.inimigo.length) {
      estado.ativoI += 1
      log.push(`${estado.npcNome} enviou ${estado.inimigo[estado.ativoI].nome}!`)
    } else {
      resultado = 'vitoria'
    }
  }

  if (jogador.hp <= 0) {
    log.push(`${nomeJ} desmaiou!`)
    const proximo = estado.jogador.findIndex((p) => p.hp > 0)
    if (proximo >= 0) {
      estado.ativoJ = proximo
      log.push(`Vai, ${estado.jogador[proximo].nome}!`)
    } else if (resultado !== 'vitoria') {
      resultado = 'derrota'
    }
  }

  if (!resultado && estado.turno >= LIMITE_TURNOS) {
    log.push('A luta durou tempo demais e foi encerrada.')
    resultado = 'derrota'
  }

  estado.log = log
  return { estado, derrotados, resultado }
}

// opcoes: { chanceMelhor (%), esforco (golpe Struggle), status (statusDe(cfg)), rng }.
// Sem esforco, a regra do impasse fica desligada.
// Retorna { estado, derrotados, resultado } ou { erro }.
// estado.passos/animar: usados pela tela para mostrar cada acerto com atraso.
export function simularTurno(original, chaveGolpe, opcoes = {}) {
  const { chanceMelhor = 100, esforco = null, rng = Math.random, status: st = statusDe() } = opcoes
  const estado = structuredClone(original)
  estado.passos = []
  estado.animar = false
  const jogador = estado.jogador[estado.ativoJ]
  const inimigo = estado.inimigo[estado.ativoI]
  if (!jogador || !inimigo) return { erro: 'Estado da batalha inválido.' }

  const forcadoJ = estaForcado(jogador)
  const forcadoI = estaForcado(inimigo)

  // Se o jogador está carregando ou recarregando, a escolha de golpe é ignorada.
  let golpeJ = jogador.golpes.find((g) => g.chave === chaveGolpe)
  if (!golpeJ && !forcadoJ) return { erro: 'Esse golpe não está disponível.' }
  let golpeI = escolherGolpeNpc(inimigo, jogador, chanceMelhor, rng, st)
  if (!golpeI && !forcadoI) return { erro: 'O inimigo não tem golpes.' }

  const nomeJ = jogador.nome
  const nomeI = `${inimigo.nome} inimigo`
  const log = []

  // Ninguém consegue causar dano: os dois usam Struggle.
  if (esforco && !forcadoJ && !forcadoI && impasse(jogador, inimigo)) {
    golpeJ = esforco
    golpeI = esforco
    log.push('Nenhum dos dois consegue causar dano! Os dois usam Struggle.')
  }

  const acaoJ = decidirAcao(jogador, golpeJ)
  const acaoI = decidirAcao(inimigo, golpeI)

  // Ordem: prioridade; empate: Speed (com paralisia); empate: o jogador.
  const prioJ = prioridadeDaAcao(acaoJ)
  const prioI = prioridadeDaAcao(acaoI)
  const jogadorPrimeiro =
    prioJ !== prioI ? prioJ > prioI : velocidade(jogador, st) >= velocidade(inimigo, st)
  const ordem = jogadorPrimeiro ? ['j', 'i'] : ['i', 'j']

  const hpInicioJ = jogador.hp
  const hpInicioI = inimigo.hp
  const ctxJ = { estado, st, ladoA: 'j', idxA: estado.ativoJ, ladoD: 'i', idxD: estado.ativoI }
  const ctxI = { estado, st, ladoA: 'i', idxA: estado.ativoI, ladoD: 'j', idxD: estado.ativoJ }

  for (const lado of ordem) {
    if (jogador.hp <= 0 || inimigo.hp <= 0) break
    if (lado === 'j') {
      agir(jogador, inimigo, acaoJ, nomeJ, nomeI, log, rng, jogador.hp < hpInicioJ, ctxJ)
    } else {
      agir(inimigo, jogador, acaoI, nomeI, nomeJ, log, rng, inimigo.hp < hpInicioI, ctxI)
    }
  }

  efeitosFinais(estado, st, log, nomeJ, nomeI)
  return resolver(estado, nomeJ, nomeI, log)
}

// Troca o Pokémon em campo. Gasta o turno: o inimigo ataca quem entra.
// Trocar cancela carga, recarga e confusão de quem sai (o status principal fica).
// Retorna o mesmo formato de simularTurno.
export function simularTroca(original, indiceNovo, opcoes = {}) {
  const { chanceMelhor = 100, esforco = null, rng = Math.random, status: st = statusDe() } = opcoes
  const estado = structuredClone(original)
  estado.passos = []
  estado.animar = false
  const atual = estado.jogador[estado.ativoJ]
  const inimigo = estado.inimigo[estado.ativoI]
  if (!atual || !inimigo) return { erro: 'Estado da batalha inválido.' }

  const i = Number(indiceNovo)
  const novo = Number.isInteger(i) ? estado.jogador[i] : undefined
  if (!novo) return { erro: 'Pokémon inválido.' }
  if (i === estado.ativoJ) return { erro: 'Esse Pokémon já está em campo.' }
  if (novo.hp <= 0) return { erro: 'Esse Pokémon não pode lutar (desmaiado).' }

  const log = [`${atual.nome}, volte!`, `Vai, ${novo.nome}!`]
  limparEstadoDeGolpe(atual)
  limparEstadoDeGolpe(novo)
  estado.ativoJ = i

  const forcadoI = estaForcado(inimigo)
  let golpeI = escolherGolpeNpc(inimigo, novo, chanceMelhor, rng, st)
  if (esforco && !forcadoI && impasse(novo, inimigo)) golpeI = esforco
  if (!golpeI && !forcadoI) return { erro: 'O inimigo não tem golpes.' }

  const nomeI = `${inimigo.nome} inimigo`
  const ctxI = { estado, st, ladoA: 'i', idxA: estado.ativoI, ladoD: 'j', idxD: i }
  agir(inimigo, novo, decidirAcao(inimigo, golpeI), nomeI, novo.nome, log, rng, false, ctxI)

  efeitosFinais(estado, st, log, novo.nome, nomeI)
  return resolver(estado, novo.nome, nomeI, log)
}