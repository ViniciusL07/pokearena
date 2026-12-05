'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { sair as sairAction } from '@/app/actions/auth'

const LINKS_PUBLICOS = [
  { href: '/', rotulo: 'Início' },
  { href: '/pokedex', rotulo: 'Pokédex' },
  { href: '/buscar', rotulo: 'Buscador' },
]

const LINKS_LOGADO = [
  { href: '/meus-pokemon', rotulo: 'Meus Pokémon' },
  { href: '/times', rotulo: 'Times' },
  { href: '/run', rotulo: 'Run' },
  { href: '/loja', rotulo: 'Loja' },
  { href: '/ginasios', rotulo: 'Ginásios' },
  { href: '/elite-quatro', rotulo: 'Elite 4' },
  { href: '/ranking', rotulo: 'Ranking' },
]

function ItemMenu({ href, rotulo, ativo, aoClicar }) {
  return (
    <Link
      href={href}
      onClick={aoClicar}
      className={
        'rounded-md px-3 py-2 text-sm font-medium transition ' +
        (ativo
          ? 'bg-yellow-400 text-red-800'
          : 'text-white hover:bg-red-500')
      }
    >
      {rotulo}
    </Link>
  )
}

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [supabase] = useState(() => createClient())
  const [perfil, setPerfil] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [menuAberto, setMenuAberto] = useState(false)

  useEffect(() => {
    let ativo = true

    async function carregar() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        if (ativo) {
          setPerfil(null)
          setCarregando(false)
        }
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('username, money, is_admin')
        .eq('id', user.id)
        .single()

      if (ativo) {
        setPerfil(data ?? null)
        setCarregando(false)
      }
    }

    carregar()

    // A loja avisa quando o dinheiro muda.
    const aoAtualizar = () => carregar()
    window.addEventListener('pokearena:perfil', aoAtualizar)

    // Atualiza ao logar/deslogar (setTimeout evita chamar o Supabase dentro do callback).
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      setTimeout(carregar, 0)
    })

    return () => {
      ativo = false
      window.removeEventListener('pokearena:perfil', aoAtualizar)
      subscription.unsubscribe()
    }
  }, [supabase, pathname]) // recarrega a cada troca de rota (atualiza o dinheiro)

  async function sair() {
    await sairAction()
    setPerfil(null)
    setMenuAberto(false)
    router.push('/')
    router.refresh()
  }

  function fecharMenu() {
    setMenuAberto(false)
  }

  const links = [
    ...LINKS_PUBLICOS,
    ...(perfil ? LINKS_LOGADO : []),
    ...(perfil?.is_admin ? [{ href: '/admin', rotulo: 'Admin' }] : []),
  ]

  function estaAtivo(href) {
    return href === '/' ? pathname === '/' : pathname.startsWith(href)
  }

  return (
    <header className="sticky top-0 z-50 bg-red-600 shadow-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          onClick={fecharMenu}
          className="flex items-center gap-2 text-xl font-extrabold text-white"
        >
          <span className="inline-block h-6 w-6 rounded-full border-4 border-white bg-gradient-to-b from-red-400 to-white" />
          PokéArena
        </Link>

        <button
          type="button"
          className="rounded-md px-3 py-2 text-white hover:bg-red-500 md:hidden"
          onClick={() => setMenuAberto((aberto) => !aberto)}
          aria-label="Abrir menu"
        >
          ☰
        </button>

        <div
          className={
            (menuAberto ? 'flex' : 'hidden') +
            ' absolute left-0 right-0 top-full flex-col gap-1 bg-red-600 px-4 pb-4 md:static md:flex md:flex-1 md:flex-row md:items-center md:justify-between md:p-0'
          }
        >
          <div className="flex flex-col gap-1 md:flex-row md:flex-wrap">
            {links.map((link) => (
              <ItemMenu
                key={link.href}
                href={link.href}
                rotulo={link.rotulo}
                ativo={estaAtivo(link.href)}
                aoClicar={fecharMenu}
              />
            ))}
          </div>

          <div className="mt-2 flex flex-col gap-2 md:mt-0 md:flex-row md:items-center">
            {carregando ? (
              <span className="px-3 text-sm text-red-100">...</span>
            ) : perfil ? (
              <>
                <span className="px-3 text-sm text-white">
                  {perfil.username}
                </span>
                <span className="rounded-full bg-yellow-400 px-3 py-1 text-sm font-bold text-red-800">
                  ₽ {Number(perfil.money).toLocaleString('pt-BR')}
                </span>
                <button
                  type="button"
                  onClick={sair}
                  className="rounded-md border border-white px-3 py-2 text-sm font-medium text-white hover:bg-red-500"
                >
                  Sair
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={fecharMenu}
                  className="rounded-md px-3 py-2 text-sm font-medium text-white hover:bg-red-500"
                >
                  Entrar
                </Link>
                <Link
                  href="/cadastro"
                  onClick={fecharMenu}
                  className="rounded-md bg-yellow-400 px-3 py-2 text-sm font-bold text-red-800 hover:bg-yellow-300"
                >
                  Cadastrar
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  )
}