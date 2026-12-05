import EditorTms from '@/components/admin/EditorTms'
import { exigirAdmin } from '@/lib/auth'
import { nomeBonito } from '@/lib/pokemon'

export const metadata = { title: 'TMs | Admin' }

export default async function PaginaTmsAdmin() {
  const { supabase } = await exigirAdmin()

  const { data, error } = await supabase
    .from('tm_catalog')
    .select('tm_number, move_key, price')
    .order('tm_number', { ascending: true })

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Erro: {error.message}. Confira se <code>sql/tms.sql</code> foi executado.
      </p>
    )
  }

  const linhas = (data ?? []).map((t) => ({
    tm: t.tm_number,
    nome: nomeBonito(t.move_key),
    preco: t.price,
  }))

  return <EditorTms linhasIniciais={linhas} />
}