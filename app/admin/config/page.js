import FormularioConfig from '@/components/admin/FormularioConfig'
import { exigirAdmin } from '@/lib/auth'

export const metadata = { title: 'Configurações | Admin' }

export default async function PaginaConfig() {
  const { supabase } = await exigirAdmin()

  const { data, error } = await supabase
    .from('game_config')
    .select('key, value, label, group_name')
    .order('group_name', { ascending: true })
    .order('key', { ascending: true })

  if (error) {
    return <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">Erro: {error.message}</p>
  }

  const mapa = new Map()
  for (const linha of data ?? []) {
    const nome = linha.group_name || 'Geral'
    if (!mapa.has(nome)) mapa.set(nome, [])
    mapa.get(nome).push({ key: linha.key, label: linha.label || linha.key, value: Number(linha.value) })
  }
  const grupos = [...mapa.entries()].map(([nome, itens]) => ({ nome, itens }))

  return <FormularioConfig grupos={grupos} />
}