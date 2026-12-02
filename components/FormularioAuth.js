'use client'

import Link from 'next/link'
import { useState } from 'react'
import { cadastrar, entrar } from '@/app/actions/auth'

function Campo({ rotulo, nome, tipo = 'text', valor, aoMudar, dica, autoComplete }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
      {rotulo}
      <input
        name={nome}
        type={tipo}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        autoComplete={autoComplete}
        required
        className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
      />
      {dica && <span className="text-xs font-normal text-slate-500">{dica}</span>}
    </label>
  )
}

export default function FormularioAuth({ modo }) {
  const ehCadastro = modo === 'cadastro'

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [erro, setErro] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function enviar(formData) {
    setErro('')
    setIsLoading(true)
    try {
      const acao = ehCadastro ? cadastrar : entrar
      // Em caso de sucesso a action faz redirect e a navegação acontece sozinha.
      const resultado = await acao(formData)
      if (resultado?.erro) setErro(resultado.erro)
    } catch {
      setErro('Falha de conexão. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="mb-1 text-2xl font-extrabold text-red-600">
        {ehCadastro ? 'Criar conta' : 'Entrar'}
      </h1>
      <p className="mb-5 text-sm text-slate-500">
        {ehCadastro
          ? 'Cadastre-se para escolher seu inicial e começar a jogar.'
          : 'Acesse sua conta para continuar sua jornada.'}
      </p>

      <form action={enviar} className="flex flex-col gap-4">
        {ehCadastro && (
          <Campo
            rotulo="Nome de usuário"
            nome="username"
            valor={username}
            aoMudar={setUsername}
            autoComplete="username"
            dica="3 a 20 caracteres: letras, números ou _"
          />
        )}
        <Campo
          rotulo="E-mail"
          nome="email"
          tipo="email"
          valor={email}
          aoMudar={setEmail}
          autoComplete="email"
        />
        <Campo
          rotulo="Senha"
          nome="senha"
          tipo="password"
          valor={senha}
          aoMudar={setSenha}
          autoComplete={ehCadastro ? 'new-password' : 'current-password'}
          dica={ehCadastro ? 'Mínimo de 6 caracteres' : undefined}
        />
        {ehCadastro && (
          <Campo
            rotulo="Confirmar senha"
            nome="confirmar"
            tipo="password"
            valor={confirmar}
            aoMudar={setConfirmar}
            autoComplete="new-password"
          />
        )}

        {erro && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="rounded-lg bg-red-600 px-4 py-3 font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Aguarde...' : ehCadastro ? 'Cadastrar' : 'Entrar'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        {ehCadastro ? (
          <>
            Já tem conta?{' '}
            <Link href="/login" className="font-bold text-red-600 hover:underline">
              Entrar
            </Link>
          </>
        ) : (
          <>
            Ainda não tem conta?{' '}
            <Link href="/cadastro" className="font-bold text-red-600 hover:underline">
              Cadastre-se
            </Link>
          </>
        )}
      </p>
    </div>
  )
}