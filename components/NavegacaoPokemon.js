'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

// Barra de navegação da página do Pokémon: voltar + anterior/próximo.
export function NavegacaoPadrao({ numero, total, origem = 'pokedex' }) {
  const doBuscador = origem === 'buscar'
  const sufixo = doBuscador ? '?de=buscar' : ''
  const voltar = doBuscador
    ? { href: '/buscar', rotulo: '← Buscador' }
    : { href: '/pokedex', rotulo: '← Pokédex' }

  return (
    <div className="flex items-center justify-between text-sm">
      <Link href={voltar.href} className="font-bold text-red-600 hover:underline">
        {voltar.rotulo}
      </Link>
      <div className="flex gap-4">
        {numero > 1 && (
          <Link href={`/pokemon/${numero - 1}${sufixo}`} className="text-slate-600 hover:underline">
            ‹ Anterior
          </Link>
        )}
        {numero < total && (
          <Link href={`/pokemon/${numero + 1}${sufixo}`} className="text-slate-600 hover:underline">
            Próximo ›
          </Link>
        )}
      </div>
    </div>
  )
}

// Lê ?de=buscar no navegador (a página continua estática).
export default function NavegacaoPokemon({ numero, total }) {
  const params = useSearchParams()
  const origem = params.get('de') === 'buscar' ? 'buscar' : 'pokedex'
  return <NavegacaoPadrao numero={numero} total={total} origem={origem} />
}