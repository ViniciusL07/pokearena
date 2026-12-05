'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ABAS = [
  { href: '/loja', rotulo: 'Bolas e doces' },
  { href: '/loja/tms', rotulo: 'TMs e HMs' },
  { href: '/loja/tutores', rotulo: 'Move Tutors' },
]

export default function SubMenuLoja() {
  const pathname = usePathname()

  return (
    <div className="mb-6 flex gap-2 border-b border-slate-200 pb-3">
      {ABAS.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          className={
            'rounded-full px-4 py-1.5 text-sm font-bold transition ' +
            (pathname === aba.href
              ? 'bg-red-600 text-white'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100')
          }
        >
          {aba.rotulo}
        </Link>
      ))}
    </div>
  )
}