import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// Retorna { supabase, user } (user = null se não logado).
export async function getUsuario() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims) return { supabase, user: null }
  return { supabase, user: { id: data.claims.sub, email: data.claims.email } }
}

// Para páginas/ações restritas: sem sessão, vai para /login.
export async function exigirUsuario() {
  const resultado = await getUsuario()
  if (!resultado.user) redirect('/login')
  return resultado
}

// Para /admin: exige sessão E profiles.is_admin = true.
export async function exigirAdmin() {
  const resultado = await exigirUsuario()
  const { data } = await resultado.supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', resultado.user.id)
    .single()
  if (!data?.is_admin) redirect('/')
  return resultado
}