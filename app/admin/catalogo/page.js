import EditorCatalogo from '@/components/admin/EditorCatalogo'
import { exigirAdmin } from '@/lib/auth'
import { listarPokemon } from '@/lib/pokemon'

export const metadata = { title: 'Catálogo | Admin' }

export default async function PaginaCatalogo() {
  const { supabase } = await exigirAdmin()

  const [{ data, error }, lista] = await Promise.all([
    supabase
      .from('pokemon_catalog')
      .select('pokemon_id, rarity, catch_difficulty')
      .order('pokemon_id', { ascending: true }),
    listarPokemon(),
  ])

  if (error) {
    return <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">Erro: {error.message}</p>
  }

  const nomes = Object.fromEntries(lista.map((p) => [p.id, p.nome]))
  const linhas = (data ?? []).map((l) => ({
    id: l.pokemon_id,
    nome: nomes[l.pokemon_id] ?? String(l.pokemon_id),
    rarity: l.rarity,
    difficulty: l.catch_difficulty,
  }))

  return <EditorCatalogo linhasIniciais={linhas} />
}