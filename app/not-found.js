import Link from 'next/link'

export default function NaoEncontrada() {
  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-4xl font-extrabold text-red-600">404</h1>
      <p className="max-w-md text-slate-600">
        Esse Pokémon fugiu! A página que você procura não existe ou foi movida.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white hover:bg-red-500"
      >
        Voltar ao início
      </Link>
    </section>
  )
}