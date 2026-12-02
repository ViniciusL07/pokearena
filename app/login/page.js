import { redirect } from 'next/navigation'
import { getUsuario } from '@/lib/auth'
import FormularioAuth from '@/components/FormularioAuth'

export const metadata = { title: 'Entrar | PokéArena' }

export default async function PaginaLogin() {
  const { user } = await getUsuario()
  if (user) redirect('/')

  return <FormularioAuth modo="login" />
}