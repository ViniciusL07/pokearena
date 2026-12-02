import Link from 'next/link'
import Image from 'next/image'
import { nomeBonito, urlSprite } from '@/lib/pokemon'

export default function CartaoPokemon({ id, nome, bloqueado = false }) {
  const numero = `#${String(id).padStart(3, '0')}`

  const conteudo = (
    <div
      className={
        'flex flex-col items-center rounded-xl border bg-white p-3 text-center shadow-sm transition ' +
        (bloqueado
          ? 'border-slate-200'
          : 'border-slate-200 hover:-translate-y-1 hover:border-red-400 hover:shadow-md')
      }
    >
      <Image
        src={urlSprite(id)}
        alt={bloqueado ? 'Pokémon bloqueado' : nomeBonito(nome)}
        width={96}
        height={96}
        className={bloqueado ? 'brightness-0 opacity-25' : ''}
      />
      <span className="mt-1 text-xs text-slate-400">{numero}</span>
      <span className="text-sm font-bold text-slate-800">
        {bloqueado ? '???' : nomeBonito(nome)}
      </span>
    </div>
  )

  if (bloqueado) return conteudo

  return (
    <Link href={`/pokemon/${id}`} className="block">
      {conteudo}
    </Link>
  )
}