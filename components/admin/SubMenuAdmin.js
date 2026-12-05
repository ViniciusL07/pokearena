'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ABAS = [
  { href: '/admin', rotulo: 'Painel', exato: true },
  { href: '/admin/config', rotulo: 'Configurações' },
  { href: '/admin/itens', rotulo: 'Itens' },
  { href: '/admin/catalogo', rotulo: 'Catálogo' },
  { href: '/admin/tms', rotulo: 'TMs' },
  { href: '/admin/tutores', rotulo: 'Tutores' },
  { href: '/admin/ginasios', rotulo: 'Ginásios' },
  { href: '/admin/testes', rotulo: 'Ferramentas de teste' },
]

export default function SubMenuAdmin() {
  const pathname = usePathname()

  return (
    <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
      {ABAS.map((aba) => {
        const ativa = aba.exato ? pathname === aba.href : pathname.startsWith(aba.href)
        return (
          <Link
            key={aba.href}
            href={aba.href}
            className={
              'rounded-full px-4 py-1.5 text-sm font-bold transition ' +
              (ativa
                ? 'bg-red-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100')
            }
          >
            {aba.rotulo}
          </Link>
        )
      })}
    </div>
  )
}