import { cache } from 'react'
import { golpeDaPokeApi, usavel } from '@/lib/golpes'
import { nomeBonito, TOTAL_POKEMON } from '@/lib/pokemon'
import { TM_POR_GOLPE, TUTORES } from '@/lib/tms'

const API = 'https://pokeapi.co/api/v2'

function idDaUrl(url) {
  const partes = url.split('/').filter(Boolean)
  return Number(partes[partes.length - 1])
}

// Busca JSON com cache permanente (SSG). Retorna null em 404.
async function buscar(caminho) {
  const url = caminho.startsWith('http') ? caminho : `${API}${caminho}`
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      const resp = await fetch(url, { cache: 'force-cache' })
      if (resp.status === 404) return null
      if (resp.ok) return await resp.json()
    } catch {
      // falha de rede: tenta de novo abaixo
    }
    await new Promise((r) => setTimeout(r, 500 * tentativa))
  }
  throw new Error(`Falha ao consultar ${url}`)
}

// Prefere português; se não existir, usa inglês.
function escolherIdioma(entradas = []) {
  for (const idioma of ['pt-BR', 'pt', 'en']) {
    const achada = entradas.find((e) => e.language?.name === idioma)
    if (achada) return achada
  }
  return null
}

function limparTexto(texto = '') {
  return texto.replace(/[\n\f\r]+/g, ' ').trim()
}

async function montarHabilidades(pokemon) {
  return Promise.all(
    pokemon.abilities.map(async (a) => {
      const dados = await buscar(a.ability.url)
      const efeito = escolherIdioma(dados?.effect_entries)?.short_effect
      const sabor = escolherIdioma(dados?.flavor_text_entries)?.flavor_text
      return {
        nome: nomeBonito(a.ability.name),
        oculta: a.is_hidden,
        descricao: limparTexto(efeito || sabor || 'Sem descrição disponível.'),
      }
    })
  )
}

// Jogos da 3ª geração, em ordem de prioridade (Fire Red primeiro).
const GRUPOS_VERSAO = ['firered-leafgreen', 'emerald', 'ruby-sapphire']

function detalheLevelUp(movimento, grupo) {
  return movimento.version_group_details.find(
    (d) => d.version_group.name === grupo && d.move_learn_method.name === 'level-up'
  )
}

// Golpes aprendidos por level-up no Fire Red (ou no jogo de reserva), com tipo/poder/categoria/efeitos.
async function montarGolpes(pokemon) {
  const grupo = GRUPOS_VERSAO.find((g) => pokemon.moves.some((m) => detalheLevelUp(m, g)))
  if (!grupo) return []

  const aprendidos = []
  for (const m of pokemon.moves) {
    const detalhe = detalheLevelUp(m, grupo)
    if (detalhe) {
      aprendidos.push({
        chave: m.move.name,
        url: m.move.url,
        nivel: detalhe.level_learned_at,
      })
    }
  }

  const golpes = await Promise.all(
    aprendidos.map(async (g) => {
      const dados = await buscar(g.url)
      return { ...golpeDaPokeApi(g.chave, dados), nivel: g.nivel }
    })
  )

  return golpes.sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome))
}

function aprendePor(movimento, grupo, metodo) {
  return movimento.version_group_details.some(
    (d) => d.version_group.name === grupo && d.move_learn_method.name === metodo
  )
}

// TMs/HMs e golpes de Move Tutor aceitos pelo jogo (Fire Red, ou jogo de reserva).
// tm = número (HM = 101+) ou null; tutor = true se vem só do tutor. nivel 0 = sempre disponível.
// Se algo falhar aqui, devolve [] e não derruba os golpes por nível.
async function montarTms(pokemon) {
  try {
    const achar = (metodo) =>
      GRUPOS_VERSAO.find((g) => pokemon.moves.some((m) => aprendePor(m, g, metodo)))
    const grupoTm = achar('machine')
    const grupoTutor = achar('tutor')

    const ehTm = (m) =>
      Boolean(TM_POR_GOLPE[m.move.name]) && grupoTm && aprendePor(m, grupoTm, 'machine')
    const ehTutor = (m) =>
      TUTORES.has(m.move.name) && grupoTutor && aprendePor(m, grupoTutor, 'tutor')

    const candidatos = pokemon.moves.filter((m) => ehTm(m) || ehTutor(m))
    const lista = await Promise.all(
      candidatos.map(async (m) => {
        const dados = await buscar(m.move.url)
        const tm = ehTm(m) ? TM_POR_GOLPE[m.move.name] : null
        return { ...golpeDaPokeApi(m.move.name, dados), nivel: 0, tm, tutor: !tm }
      })
    )
    return lista
      .filter(usavel)
      .sort((a, b) => (a.tm ?? 999) - (b.tm ?? 999) || a.nome.localeCompare(b.nome))
  } catch (e) {
    console.error('Erro ao montar as TMs e tutores:', e.message)
    return []
  }
}

// Texto do requisito de evolução (como evoluir PARA este Pokémon).
export function descreverEvolucao(detalhes = []) {
  if (!detalhes.length) return null
  const textos = detalhes.map((d) => {
    if (d.min_level) return `Nível ${d.min_level}`
    if (d.trigger?.name === 'use-item' && d.item)
      return `Pedra: ${nomeBonito(d.item.name)}`
    if (d.trigger?.name === 'trade') return 'Troca'
    if (d.min_happiness) return 'Felicidade'
    return 'Condição especial'
  })
  return [...new Set(textos)].join(' ou ')
}

// Converte a cadeia da PokéAPI em árvore só com espécies 1-151.
function converterCadeia(no, mostrarRequisito) {
  const id = idDaUrl(no.species.url)
  const dentro = id <= TOTAL_POKEMON
  const filhos = no.evolves_to.flatMap((f) => converterCadeia(f, dentro))

  if (!dentro) return filhos // promove os filhos, descartando a espécie fora dos 151

  return [
    {
      id,
      nome: nomeBonito(no.species.name),
      requisito: mostrarRequisito ? descreverEvolucao(no.evolution_details) : null,
      filhos,
    },
  ]
}

async function montarEvolucao(especie) {
  if (!especie.evolution_chain?.url) return null
  const cadeia = await buscar(especie.evolution_chain.url)
  if (!cadeia) return null
  return converterCadeia(cadeia.chain, false)[0] ?? null
}

// Ids das formas anteriores (só 1-151) de um Pokémon, da base até a imediatamente anterior.
function idsAnteriores(no, id, trilha = []) {
  if (!no) return null
  if (no.id === id) return trilha
  for (const filho of no.filhos) {
    const achado = idsAnteriores(filho, id, [...trilha, no.id])
    if (achado) return achado
  }
  return null
}

// Junta os golpes por nível das pré-evoluções (marcados com herdadoDe).
// Um golpe herdado só entra se o Pokémon não aprende o mesmo golpe naquele nível ou antes.
// Se algo falhar, devolve só os golpes próprios.
async function herdarGolpes(proprios, evolucao, id) {
  try {
    const anteriores = idsAnteriores(evolucao, id) ?? []
    if (anteriores.length === 0) return proprios

    const listas = await Promise.all(
      anteriores.map(async (aid) => {
        const p = await buscar(`/pokemon/${aid}`)
        if (!p) return []
        const gs = await montarGolpes(p)
        return gs.map((g) => ({ ...g, herdadoDe: nomeBonito(p.name) }))
      })
    )

    // Golpes que o Pokémon já aprende por conta própria (em qualquer nível) nunca são herdados.
    const proprios_ = new Set(proprios.map((g) => g.chave))

    const herdados = new Map()
    for (const g of listas.flat()) {
      if (proprios_.has(g.chave)) continue
      const jaHerdado = herdados.get(g.chave)
      if (!jaHerdado || g.nivel < jaHerdado.nivel) herdados.set(g.chave, g)
    }
  
    return [...proprios, ...herdados.values()].sort(
      (a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome)
    )
  } catch (e) {
    console.error('Erro ao herdar golpes das pré-evoluções:', e.message)
    return proprios
  }
}

// React cache(): generateMetadata e a página compartilham o mesmo resultado.
export const obterPokemonCompleto = cache(async (id) => {
  const [pokemon, especie] = await Promise.all([
    buscar(`/pokemon/${id}`),
    buscar(`/pokemon-species/${id}`),
  ])
  if (!pokemon || !especie) return null

  const [habilidades, golposProprios, evolucao, tms] = await Promise.all([
    montarHabilidades(pokemon),
    montarGolpes(pokemon),
    montarEvolucao(especie),
    montarTms(pokemon),
  ])
  const golpes = await herdarGolpes(golposProprios, evolucao, pokemon.id)

  const stats = pokemon.stats.map((s) => ({
    chave: s.stat.name,
    valor: s.base_stat,
  }))

  return {
    id: pokemon.id,
    nome: nomeBonito(pokemon.name),
    tipos: [...pokemon.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    altura: pokemon.height / 10,
    peso: pokemon.weight / 10,
    categoria: limparTexto(escolherIdioma(especie.genera)?.genus ?? ''),
    descricao: limparTexto(
      escolherIdioma(especie.flavor_text_entries)?.flavor_text ??
        'Sem descrição disponível.'
    ),
    habilidades,
    golpes,
    tms,
    stats,
    total: stats.reduce((soma, s) => soma + s.valor, 0),
    evolucao,
  }
})