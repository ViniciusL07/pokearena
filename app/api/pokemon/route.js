import { listarPokemonComTipos } from '@/lib/pokemonLista'
import { TIPOS } from '@/lib/tipos'

export async function GET(request) {
  const params = request.nextUrl.searchParams
  const nome = (params.get('nome') ?? '').trim().toLowerCase()
  const tipo = (params.get('tipo') ?? '').trim()

  if (tipo && !TIPOS.some((t) => t.valor === tipo)) {
    return Response.json({ erro: 'Tipo inválido.' }, { status: 400 })
  }

  try {
    let lista = await listarPokemonComTipos()

    if (tipo) lista = lista.filter((p) => p.tipos.includes(tipo))
    if (nome) {
      const numero = nome.replace('#', '')
      lista = lista.filter((p) => p.nome.includes(nome) || String(p.id) === numero)
    }

    return Response.json({ total: lista.length, pokemon: lista })
  } catch {
    return Response.json(
      { erro: 'Não foi possível consultar a PokéAPI agora.' },
      { status: 502 }
    )
  }
}