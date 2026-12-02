import { cache } from 'react'
import { nomeBonito, TOTAL_POKEMON } from '@/lib/pokemon'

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

// Golpes aprendidos por level-up em Fire Red, com tipo/poder/categoria.
// Jogos da 3ª geração, em ordem de prioridade (Fire Red primeiro).
const GRUPOS_VERSAO = ['firered-leafgreen', 'emerald', 'ruby-sapphire']

function detalheLevelUp(movimento, grupo) {
  return movimento.version_group_details.find(
    (d) => d.version_group.name === grupo && d.move_learn_method.name === 'level-up'
  )
}

// Golpes aprendidos por level-up no Fire Red (ou no jogo de reserva), com tipo/poder/categoria.
async function montarGolpes(pokemon) {
  const grupo = GRUPOS_VERSAO.find((g) =>
    pokemon.moves.some((m) => detalheLevelUp(m, g))
  )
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
      return {
        chave: g.chave,
        nome: nomeBonito(g.chave),
        nivel: g.nivel,
        tipo: dados?.type?.name ?? 'normal',
        poder: dados?.power ?? null,
        categoria: dados?.damage_class?.name ?? 'status',
      }
    })
  )

  return golpes.sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome))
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

// React cache(): generateMetadata e a página compartilham o mesmo resultado.
export const obterPokemonCompleto = cache(async (id) => {
  const [pokemon, especie] = await Promise.all([
    buscar(`/pokemon/${id}`),
    buscar(`/pokemon-species/${id}`),
  ])
  if (!pokemon || !especie) return null

  const [habilidades, golpes, evolucao] = await Promise.all([
    montarHabilidades(pokemon),
    montarGolpes(pokemon),
    montarEvolucao(especie),
  ])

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
    stats,
    total: stats.reduce((soma, s) => soma + s.valor, 0),
    evolucao,
  }
})