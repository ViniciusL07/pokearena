import CartaoPokemon from '@/components/CartaoPokemon'
import { getUsuario } from '@/lib/auth'
import { listarPokemon, idsDoTipo, TOTAL_POKEMON } from '@/lib/pokemon'
import { TIPOS, rotuloTipo } from '@/lib/tipos'

export default async function PaginaPokedex({ searchParams }) {
  const params = await searchParams
  const nome = String(params.nome ?? '').trim().toLowerCase()
  const tipoBruto = String(params.tipo ?? '')
  const tipo = TIPOS.some((t) => t.valor === tipoBruto) ? tipoBruto : ''

  let lista
  try {
    lista = await listarPokemon()
    if (tipo) {
      const ids = await idsDoTipo(tipo)
      lista = lista.filter((p) => ids.has(p.id))
    }
  } catch {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Não foi possível carregar a Pokédex agora. Tente novamente em instantes.
      </p>
    )
  }

  if (nome) {
    lista = lista.filter(
      (p) => p.nome.includes(nome) || String(p.id) === nome.replace('#', '')
    )
  }

  // Logado: busca as espécies já obtidas. Deslogado: tudo aparece liberado.
  const { supabase, user } = await getUsuario()
  let obtidos = null
  if (user) {
    const { data } = await supabase
      .from('pokedex_entries')
      .select('pokemon_id')
      .eq('user_id', user.id)
    obtidos = new Set((data ?? []).map((l) => l.pokemon_id))
  }

  return (
    <div>
      <p className="mb-4 text-sm text-slate-600">
        {obtidos && (
          <span className="mr-3 rounded-full bg-yellow-400 px-3 py-1 font-bold text-red-800">
            {obtidos.size}/{TOTAL_POKEMON} obtidos
          </span>
        )}
        {lista.length} Pokémon encontrados
        {tipo && <> do tipo <strong>{rotuloTipo(tipo)}</strong></>}
        {nome && <> para &quot;{nome}&quot;</>}
      </p>

      {lista.length === 0 ? (
        <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
          Nenhum Pokémon encontrado com esses filtros.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {lista.map((p) => (
            <CartaoPokemon
              key={p.id}
              id={p.id}
              nome={p.nome}
              bloqueado={obtidos ? !obtidos.has(p.id) : false}
            />
          ))}
        </div>
      )}
    </div>
  )
}