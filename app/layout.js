import './globals.css'
import Navbar from '@/components/Navbar'

export const metadata = {
  title: 'PokéArena',
  description: 'Jogo roguelike com os 151 Pokémon da primeira geração.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          {children}
        </main>
        <footer className="border-t border-slate-200 py-4 text-center text-sm text-slate-500">
          PokéArena: trabalho de Programação Web. Dados: PokéAPI.
        </footer>
      </body>
    </html>
  )
}