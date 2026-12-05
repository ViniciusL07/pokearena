import { eficacia } from '@/lib/tabelaTipos'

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
export function calcularDano(atacante, defensor, golpe, sorteio) {
  const fisico = golpe.categoria === 'physical'
  const atk = fisico ? atacante.atk : atacante.spa
  const def = fisico ? defensor.def : defensor.spd
  const base = (((2 * atacante.nivel) / 5 + 2) * golpe.poder * atk) / def / 50 + 2
  const stab = !semTipo(golpe) && atacante.tipos.includes(golpe.tipo) ? 1.5 : 1
  const mult = semTipo(golpe) ? 1 : eficacia(golpe.tipo, defensor.tipos)
  if (mult === 0) return { dano: 0, mult }
  const dano = Math.max(1, Math.floor(base * stab * mult * (0.85 + 0.15 * sorteio)))
  return { dano, mult }
}

// Impasse: nenhum golpe de nenhum dos dois consegue causar dano ao outro (imunidade total).
export function impasse(a, b) {
  const nulo = (atq, def) =>
    atq.golpes.every((g) => !semTipo(g) && eficacia(g.tipo, def.tipos) === 0)
  return nulo(a, b) && nulo(b, a)
}

// Quantos acertos o golpe faz neste uso (1 se não for de vários acertos).
function sortearAcertos(golpe, rng) {
  const a = golpe.acertos
  if (!a) return 1
  const min = Math.max(1, a.min)
  const max = Math.max(min, a.max)
  return min + Math.floor(rng() * (max - min + 1))
}

function mediaAcertos(golpe) {
  const a = golpe.acertos
  return a ? (a.min + a.max) / 2 : 1
}

// Golpes de 2 turnos e de recarga "custam" 2 turnos na hora do NPC comparar golpes.
function turnosDoGolpe(golpe) {
  return golpe.carrega || golpe.recarga ? 2 : 1
}

function limparEstadoDeGolpe(poke) {
  poke.carga = null
  poke.recarga = false
  poke.invulneravel = false
}

function estaForcado(poke) {
  return Boolean(poke.recarga || poke.carga)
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

// atingido: o usuário já perdeu HP neste turno (para o Focus Punch).
function agir(atq, def, acao, nomeA, nomeD, log, rng, atingido) {
  if (acao.tipo === 'recarga') {
    atq.recarga = false
    log.push(`${nomeA} precisa recarregar e não pode agir.`)
    return
  }

  const golpe = acao.golpe

  if (golpe.falhaSeAtingido && atingido) {
    log.push(`${nomeA} usou ${golpe.nome}, mas perdeu a concentração!`)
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

  log.push(`${nomeA} usou ${golpe.nome}!`)

  const hpAntes = def.hp
  let feitos = 0
  let causado = 0
  let mult = 1

  if (def.invulneravel) {
    log.push(`${nomeD} está fora de alcance!`)
  } else {
    const total = sortearAcertos(golpe, rng)
    for (let i = 0; i < total && def.hp > 0; i++) {
      const r = calcularDano(atq, def, golpe, rng())
      mult = r.mult
      if (mult === 0) break
      def.hp = Math.max(0, def.hp - r.dano)
      causado += r.dano
      feitos += 1
    }

    if (mult === 0) {
      log.push(`Não afeta ${nomeD}...`)
    } else {
      if (mult > 1) log.push('É super efetivo!')
      else if (mult < 1) log.push('Não foi muito efetivo...')
      if (feitos > 1) log.push(`Acertou ${feitos} vezes!`)
      log.push(`${nomeD} sofreu ${causado} de dano.`)
    }
  }

  if (feitos > 0) {
    const removido = hpAntes - def.hp

    if (golpe.drenar > 0) {
      const cura = Math.max(1, Math.floor((removido * golpe.drenar) / 100))
      const antes = atq.hp
      atq.hp = Math.min(atq.hpMax, atq.hp + cura)
      if (atq.hp > antes) log.push(`${nomeA} recuperou ${atq.hp - antes} de HP.`)
    }

    if (golpe.recuo > 0) {
      const recuo = Math.max(1, Math.floor((removido * golpe.recuo) / 100))
      atq.hp = Math.max(0, atq.hp - recuo)
      log.push(`${nomeA} sofreu ${recuo} de dano de recuo.`)
    }

    if (golpe.recarga) {
      atq.recarga = true
      log.push(`${nomeA} precisa recarregar no próximo turno.`)
    }
  }

  if (golpe.autodestrui) {
    atq.hp = 0
    log.push(`${nomeA} se autodestruiu!`)
  }
}

// O NPC prefere o golpe de maior dano esperado (meio do fator aleatório, média de acertos,
// dividido pelos turnos que o golpe gasta). Autodestruição só sai no sorteio aleatório
// (a não ser que seja o único golpe). Com (100 - chance)% escolhe um golpe qualquer.
function escolherGolpeNpc(atacante, defensor, chance, rng) {
  const golpes = atacante.golpes
  if (golpes.length === 0) return undefined
  if (rng() * 100 >= chance) return golpes[Math.floor(rng() * golpes.length)]

  const seguros = golpes.filter((g) => !g.autodestrui)
  const candidatos = seguros.length > 0 ? seguros : golpes

  let melhores = []
  let maior = -1
  for (const g of candidatos) {
    const { dano } = calcularDano(atacante, defensor, g, 0.5)
    const esperado = (dano * mediaAcertos(g)) / turnosDoGolpe(g)
    if (esperado > maior) {
      maior = esperado
      melhores = [g]
    } else if (esperado === maior) {
      melhores.push(g)
    }
  }
  return melhores[Math.floor(rng() * melhores.length)]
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

// opcoes: { chanceMelhor (%), esforco (golpe Struggle da PokéAPI), rng }.
// Sem esforco, a regra do impasse fica desligada.
// Retorna { estado, derrotados, resultado } ou { erro }.
// resultado: null (luta continua), 'vitoria' ou 'derrota'.
export function simularTurno(original, chaveGolpe, opcoes = {}) {
  const { chanceMelhor = 100, esforco = null, rng = Math.random } = opcoes
  const estado = structuredClone(original)
  const jogador = estado.jogador[estado.ativoJ]
  const inimigo = estado.inimigo[estado.ativoI]
  if (!jogador || !inimigo) return { erro: 'Estado da batalha inválido.' }

  const forcadoJ = estaForcado(jogador)
  const forcadoI = estaForcado(inimigo)

  // Se o jogador está carregando ou recarregando, a escolha de golpe é ignorada.
  let golpeJ = jogador.golpes.find((g) => g.chave === chaveGolpe)
  if (!golpeJ && !forcadoJ) return { erro: 'Esse golpe não está disponível.' }
  let golpeI = escolherGolpeNpc(inimigo, jogador, chanceMelhor, rng)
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

  // Ordem: maior prioridade primeiro; empate de prioridade: Speed; empate de Speed: o jogador.
  const prioJ = prioridadeDaAcao(acaoJ)
  const prioI = prioridadeDaAcao(acaoI)
  const jogadorPrimeiro = prioJ !== prioI ? prioJ > prioI : jogador.spe >= inimigo.spe
  const ordem = jogadorPrimeiro ? ['j', 'i'] : ['i', 'j']

  const hpInicioJ = jogador.hp
  const hpInicioI = inimigo.hp

  for (const lado of ordem) {
    if (jogador.hp <= 0 || inimigo.hp <= 0) break
    if (lado === 'j') {
      agir(jogador, inimigo, acaoJ, nomeJ, nomeI, log, rng, jogador.hp < hpInicioJ)
    } else {
      agir(inimigo, jogador, acaoI, nomeI, nomeJ, log, rng, inimigo.hp < hpInicioI)
    }
  }

  return resolver(estado, nomeJ, nomeI, log)
}

// Troca o Pokémon em campo. Gasta o turno: o inimigo ataca quem entra.
// Trocar cancela carga e recarga de quem sai.
// Retorna o mesmo formato de simularTurno.
export function simularTroca(original, indiceNovo, opcoes = {}) {
  const { chanceMelhor = 100, esforco = null, rng = Math.random } = opcoes
  const estado = structuredClone(original)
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
  let golpeI = escolherGolpeNpc(inimigo, novo, chanceMelhor, rng)
  if (esforco && !forcadoI && impasse(novo, inimigo)) golpeI = esforco
  if (!golpeI && !forcadoI) return { erro: 'O inimigo não tem golpes.' }

  const nomeI = `${inimigo.nome} inimigo`
  agir(inimigo, novo, decidirAcao(inimigo, golpeI), nomeI, novo.nome, log, rng, false)

  return resolver(estado, novo.nome, nomeI, log)
}