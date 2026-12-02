import BuscadorPokemon from '@/components/BuscadorPokemon'

export const metadata = { title: 'Buscador | PokéArena' }

export default function PaginaBuscar() {
  return (
    <section>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Buscador</h1>
      <p className="mb-4 text-sm text-slate-600">
        Busca em tempo real usando a API própria do projeto (<code>/api/pokemon</code>).
      </p>
      <BuscadorPokemon />
    </section>
  )
}