import { rotuloTipo } from '@/lib/tipos'

const CORES = {
  normal: 'bg-stone-400',
  fire: 'bg-orange-500',
  water: 'bg-blue-500',
  electric: 'bg-yellow-400 text-slate-900',
  grass: 'bg-green-500',
  ice: 'bg-cyan-300 text-slate-900',
  fighting: 'bg-red-700',
  poison: 'bg-purple-500',
  ground: 'bg-amber-600',
  flying: 'bg-indigo-300 text-slate-900',
  psychic: 'bg-pink-500',
  bug: 'bg-lime-500',
  rock: 'bg-yellow-700',
  ghost: 'bg-violet-700',
  dragon: 'bg-indigo-600',
  dark: 'bg-slate-700',
  steel: 'bg-slate-400',
  fairy: 'bg-pink-300 text-slate-900',
}

export default function EtiquetaTipo({ tipo }) {
  const cor = CORES[tipo] ?? 'bg-slate-400'
  return (
    <span
      className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold text-white ${cor}`}
    >
      {rotuloTipo(tipo)}
    </span>
  )
}