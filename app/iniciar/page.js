import { redirect } from 'next/navigation'
import EscolherInicial from '@/components/EscolherInicial'
import { exigirUsuario } from '@/lib/auth'
import { getNumero } from '@/lib/config'

export const metadata = { title: 'Escolha seu inicial | PokéArena' }

export default async function PaginaIniciar() {
  const { supabase, user } = await exigirUsuario()

  const { count } = await supabase
    .from('owned_pokemon')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
  if (count > 0) redirect('/meus-pokemon')

  const nivelInicial = await getNumero('starter_level')
  return <EscolherInicial nivelInicial={nivelInicial} />
}