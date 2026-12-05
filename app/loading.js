export default function Carregando() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-20 text-slate-500">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-red-600" />
      <span className="text-sm">Carregando...</span>
    </div>
  )
}