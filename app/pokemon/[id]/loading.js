export default function CarregandoPokemon() {
  return (
    <div className="flex animate-pulse flex-col gap-6">
      <div className="h-5 w-32 rounded bg-slate-200" />
      <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row">
        <div className="h-56 w-56 rounded-full bg-slate-200" />
        <div className="flex flex-col gap-3">
          <div className="h-4 w-16 rounded bg-slate-200" />
          <div className="h-9 w-56 rounded bg-slate-200" />
          <div className="h-6 w-32 rounded bg-slate-200" />
        </div>
      </div>
      <div className="h-64 rounded-xl border border-slate-200 bg-white" />
    </div>
  )
}