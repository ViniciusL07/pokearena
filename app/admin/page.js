import Link from 'next/link'
import { exigirAdmin } from '@/lib/auth'

const SECOES = [
  { href: '/admin/config', titulo: 'Configurações', texto: 'Todos os números do jogo, agrupados.' },
  { href: '/admin/itens', titulo: 'Itens', texto: 'Preço e valor das bolas e doces.' },
  { href: '/admin/catalogo', titulo: 'Catálogo', texto: 'Raridade e dificuldade de captura dos 151.' },
  { href: '/admin/tms', titulo: 'TMs', texto: 'Preço de cada TM vendida na loja.' },
  { href: '/admin/tutores', titulo: 'Tutores', texto: 'Preço e requisitos (Pokédex e insígnias) dos Move Tutors.' },
  { href: '/admin/ginasios', titulo: 'Ginásios', texto: 'Nome, tipo, sinergia e treinadores (JSON).' },
  { href: '/admin/testes', titulo: 'Ferramentas de teste', texto: 'Dinheiro, sinergia, níveis, Pokémon e insígnias.' },
]

function CartaoSecao({ href, titulo, texto }) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-red-400 hover:shadow-md"
    >
      <h2 className="text-lg font-extrabold text-slate-800">{titulo}</h2>
      <p className="text-sm text-slate-600">{texto}</p>
    </Link>
  )
}

export default async function PaginaAdmin() {
  await exigirAdmin()

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SECOES.map((s) => (
        <CartaoSecao key={s.href} href={s.href} titulo={s.titulo} texto={s.texto} />
      ))}
    </div>
  )
}