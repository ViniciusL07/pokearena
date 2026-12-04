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

// sorteio: número entre 0 e 1 (vira o fator aleatório 0,85 a 1).
export function calcularDano(atacante, defensor, golpe, sorteio) {
  const fisico = golpe.categoria === 'physical'
  const atk = fisico ? atacante.atk : atacante.spa
  const def = fisico ? defensor.def : defensor.spd
  const base = (((2 * atacante.nivel) / 5 + 2) * golpe.poder * atk) / def / 50 + 2
  const stab = atacante.tipos.includes(golpe.tipo) ? 1.5 : 1
  const mult = eficacia(golpe.tipo, defensor.tipos)
  if (mult === 0) return { dano: 0, mult }
  const dano = Math.max(1, Math.floor(base * stab * mult * (0.85 + 0.15 * sorteio)))
  return { dano, mult }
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

// Simula 1 turno. Retorna { estado, derrotados, resultado } ou { erro }.
// resultado: null (luta continua), 'vitoria' ou 'derrota'.
export function simularTurno(original, chaveGolpe, chanceMelhor = 100, rng = Math.random) {
  const estado = structuredClone(original)
  const jogador = estado.jogador[estado.ativoJ]
  const inimigo = estado.inimigo[estado.ativoI]
  if (!jogador || !inimigo) return { erro: 'Estado da batalha inválido.' }

  const golpeJ = jogador.golpes.find((g) => g.chave === chaveGolpe)
  if (!golpeJ) return { erro: 'Esse golpe não está disponível.' }
  const golpeI = escolherGolpeNpc(inimigo, jogador, chanceMelhor, rng)
  if (!golpeI) return { erro: 'O inimigo não tem golpes.' }

  const nomeJ = jogador.nome
  const nomeI = `${inimigo.nome} inimigo`
  const log = []

  // Ordem por Speed; empate: o jogador age primeiro.
  const ordem = jogador.spe >= inimigo.spe ? ['j', 'i'] : ['i', 'j']
  for (const lado of ordem) {
    if (jogador.hp <= 0 || inimigo.hp <= 0) break
    if (lado === 'j') atacar(jogador, inimigo, golpeJ, nomeJ, nomeI, log, rng)
    else atacar(inimigo, jogador, golpeI, nomeI, nomeJ, log, rng)
  }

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
    if (estado.ativoJ + 1 < estado.jogador.length) {
      estado.ativoJ += 1
      log.push(`Vai, ${estado.jogador[estado.ativoJ].nome}!`)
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