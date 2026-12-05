import EditorTutores from '@/components/admin/EditorTutores'
import { exigirAdmin } from '@/lib/auth'
import { nomeBonito } from '@/lib/pokemon'

export const metadata = { title: 'Tutores | Admin' }

export default async function PaginaTutoresAdmin() {
  const { supabase } = await exigirAdmin()

  const { data, error } = await supabase
    .from('tutor_catalog')
    .select('move_key, price, min_species, min_badges')
    .order('sort_order', { ascending: true })

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Erro: {error.message}. Confira se <code>sql/status_hm_tutores.sql</code> foi executado.
      </p>
    )
  }

  const linhas = (data ?? []).map((t) => ({ ...t, nome: nomeBonito(t.move_key) }))
  return <EditorTutores linhasIniciais={linhas} />
}