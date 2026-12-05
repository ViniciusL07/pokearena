export default function BarraSinergia({ valor, maximo }) {
  const v = Number(valor) || 0
  const pct = maximo > 0 ? Math.min(100, (v / maximo) * 100) : 0

  return (
    <div className="w-full">
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-pink-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Sinergia {v.toLocaleString('pt-BR')}/{maximo}
      </p>
    </div>
  )
}