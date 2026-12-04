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

function atacar(atacante, defensor, golpe, nomeA, nomeD, log, rng) {
  log.push(`${nomeA} usou ${golpe.nome}!`)
  const { dano, mult } = calcularDano(atacante, defensor, golpe, rng())
  if (mult === 0) {
    log.push(`Não afeta ${nomeD}...`)
    return
  }
  defensor.hp = Math.max(0, defensor.hp - dano)
  if (mult > 1) log.push('É super efetivo!')
  else if (mult < 1) log.push('Não foi muito efetivo...')
  log.push(`${nomeD} sofreu ${dano} de dano.`)
}

// O NPC prefere o golpe de maior dano esperado (usa o meio do fator aleatório).
// Com (100 - chance)% de probabilidade escolhe um golpe qualquer.
function escolherGolpeNpc(atacante, defensor, chance, rng) {
  const golpes = atacante.golpes
  if (golpes.length === 0) return undefined
  if (rng() * 100 >= chance) return golpes[Math.floor(rng() * golpes.length)]

  let melhores = []
  let maior = -1
  for (const g of golpes) {
    const { dano } = calcularDano(atacante, defensor, g, 0.5)
    if (dano > maior) {
      maior = dano
      melhores = [g]
    } else if (dano === maior) {
      melhores.push(g)
    }
  }
  return melhores[Math.floor(rng() * melhores.length)]
}

// Fecha o turno: desmaios, próximo Pokémon (o primeiro vivo do time), vitória/derrota.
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
    } else {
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

  let golpeJ = jogador.golpes.find((g) => g.chave === chaveGolpe)
  if (!golpeJ) return { erro: 'Esse golpe não está disponível.' }
  let golpeI = escolherGolpeNpc(inimigo, jogador, chanceMelhor, rng)
  if (!golpeI) return { erro: 'O inimigo não tem golpes.' }

  const nomeJ = jogador.nome
  const nomeI = `${inimigo.nome} inimigo`
  const log = []

  // Ninguém consegue causar dano: os dois usam Struggle.
  if (esforco && impasse(jogador, inimigo)) {
    golpeJ = esforco
    golpeI = esforco
    log.push('Nenhum dos dois consegue causar dano! Os dois usam Struggle.')
  }

  // Ordem por Speed; empate: o jogador age primeiro.
  const ordem = jogador.spe >= inimigo.spe ? ['j', 'i'] : ['i', 'j']
  for (const lado of ordem) {
    if (jogador.hp <= 0 || inimigo.hp <= 0) break
    if (lado === 'j') atacar(jogador, inimigo, golpeJ, nomeJ, nomeI, log, rng)
    else atacar(inimigo, jogador, golpeI, nomeI, nomeJ, log, rng)
  }

  return resolver(estado, nomeJ, nomeI, log)
}

// Troca o Pokémon em campo. Gasta o turno: o inimigo ataca quem entra.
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
  estado.ativoJ = i

  let golpeI = escolherGolpeNpc(inimigo, novo, chanceMelhor, rng)
  if (esforco && impasse(novo, inimigo)) golpeI = esforco
  if (!golpeI) return { erro: 'O inimigo não tem golpes.' }

  const nomeI = `${inimigo.nome} inimigo`
  atacar(inimigo, novo, golpeI, nomeI, novo.nome, log, rng)

  return resolver(estado, novo.nome, nomeI, log)
}