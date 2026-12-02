'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const REGEX_USERNAME = /^[A-Za-z0-9_]{3,20}$/
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function traduzirErro(mensagem = '') {
  const m = mensagem.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Este e-mail já está cadastrado.'
  if (m.includes('database error'))
    return 'Não foi possível criar o perfil. Esse nome de usuário talvez já esteja em uso.'
  if (m.includes('password')) return 'Senha inválida. Use pelo menos 6 caracteres.'
  if (m.includes('rate limit') || m.includes('too many'))
    return 'Muitas tentativas. Aguarde um pouco e tente de novo.'
  if (m.includes('email')) return 'E-mail inválido.'
  return 'Não foi possível concluir a operação. Tente novamente.'
}

export async function cadastrar(formData) {
  const username = String(formData.get('username') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const senha = String(formData.get('senha') ?? '')
  const confirmar = String(formData.get('confirmar') ?? '')

  if (!REGEX_USERNAME.test(username))
    return { erro: 'O nome de usuário deve ter de 3 a 20 caracteres (letras, números ou _).' }
  if (!REGEX_EMAIL.test(email)) return { erro: 'Informe um e-mail válido.' }
  if (senha.length < 6) return { erro: 'A senha deve ter pelo menos 6 caracteres.' }
  if (senha !== confirmar) return { erro: 'As senhas não conferem.' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { username } },
  })

  if (error) return { erro: traduzirErro(error.message) }
  if (!data.session)
    return {
      erro: 'Conta criada, mas sem sessão. Verifique se "Confirm email" está desativado no Supabase.',
    }

  redirect('/')
}

export async function entrar(formData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const senha = String(formData.get('senha') ?? '')

  if (!REGEX_EMAIL.test(email) || !senha) return { erro: 'Informe e-mail e senha.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha })

  if (error) return { erro: traduzirErro(error.message) }

  redirect('/')
}

export async function sair() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  return { ok: true }
}