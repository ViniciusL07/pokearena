import Form from 'next/form'
import { TIPOS } from '@/lib/tipos'

export const metadata = { title: 'Pokédex | PokéArena' }

export default function LayoutPokedex({ children }) {
  return (
    <section>
      <h1 className="mb-4 text-3xl font-extrabold text-red-600">Pokédex</h1>

      <Form
        action="/pokedex"
        className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end"
      >
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
          Nome ou número
          <input
            name="nome"
            type="text"
            placeholder="Ex.: pikachu ou 25"
            className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700 sm:w-56">
          Tipo
          <select
            name="tipo"
            defaultValue=""
            className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
          >
            <option value="">Todos os tipos</option>
            {TIPOS.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500"
        >
          Buscar
        </button>
      </Form>

      {children}
    </section>
  )
}