import EditorGinasios from '@/components/admin/EditorGinasios'
import { exigirAdmin } from '@/lib/auth'
import { getConfig } from '@/lib/config'

export const metadata = { title: 'Ginásios | Admin' }

export default async function PaginaGinasiosAdmin() {
  const { supabase } = await exigirAdmin()

  const [{ data, error }, cfg] = await Promise.all([
    supabase
      .from('gyms')
      .select('id, kind, name, type, badge_name, synergy_required, trainers')
      .order('id', { ascending: true }),
    getConfig(),
  ])

  if (error) {
    return <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">Erro: {error.message}</p>
  }

  return <EditorGinasios ginasios={data ?? []} sinergiaMaxima={cfg.synergy_max} />
}