import { redirect } from 'next/navigation'
import { exigirUsuario } from '@/lib/auth'

// Para páginas do jogo: login + inicial escolhido.
export async function exigirInicial() {
  const resultado = await exigirUsuario()
  const { count } = await resultado.supabase
    .from('owned_pokemon')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', resultado.user.id)

  if (!count) redirect('/iniciar')
  return resultado
}