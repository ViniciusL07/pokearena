import { redirect } from 'next/navigation'
import { getUsuario } from '@/lib/auth'
import FormularioAuth from '@/components/FormularioAuth'

export const metadata = { title: 'Cadastro | PokéArena' }

export default async function PaginaCadastro() {
  const { user } = await getUsuario()
  if (user) redirect('/')

  return <FormularioAuth modo="cadastro" />
}