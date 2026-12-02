export default function BarraXp({ xp, necessario, maximo = false }) {
  const porcentagem = maximo ? 100 : Math.min(100, (xp / necessario) * 100)

  return (
    <div className="w-full">
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-blue-500" style={{ width: `${porcentagem}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {maximo ? 'Nível máximo' : `XP ${xp}/${necessario}`}
      </p>
    </div>
  )
}