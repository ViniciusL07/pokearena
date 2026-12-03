import TabelaItens from '@/components/admin/TabelaItens'
import { exigirAdmin } from '@/lib/auth'

export const metadata = { title: 'Itens | Admin' }

export default async function PaginaItens() {
  const { supabase } = await exigirAdmin()

  const { data, error } = await supabase
    .from('items')
    .select('key, name, kind, price, value, sort_order')
    .order('sort_order', { ascending: true })

  if (error) {
    return <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">Erro: {error.message}</p>
  }

  return <TabelaItens itens={data ?? []} />
}