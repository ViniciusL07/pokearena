import Link from 'next/link'
import { exigirInicial } from '@/lib/jogo'
import { TOTAL_POKEMON } from '@/lib/pokemon'

export const metadata = { title: 'Ranking | PokéArena' }

// Limite técnico de linhas exibidas (não é número de balanceamento do jogo).
const LIMITE_RANKING = 100

const ORDENS = [
  { valor: 'especies', rotulo: 'Espécies obtidas' },
  { valor: 'insignias', rotulo: 'Insígnias' },
  { valor: 'vitorias', rotulo: 'Vitórias em runs' },
]

function LinhaRanking({ posicao, jogador, totalGinasios, ordem, ehVoce }) {
  const medalha = posicao <= 3 ? 'bg-yellow-400 text-red-800' : 'bg-slate-100 text-slate-600'
  const celula = (coluna) =>
    'py-2 pr-3 ' + (ordem === coluna ? 'font-extrabold text-red-600' : 'text-slate-700')

  return (
    <tr className={'border-b border-slate-100 ' + (ehVoce ? 'bg-yellow-50' : '')}>
      <td className="py-2 pr-3">
        <span
          className={`inline-block min-w-8 rounded-full px-2 py-0.5 text-center text-xs font-bold ${medalha}`}
        >
          {posicao}º
        </span>
      </td>
      <td className="py-2 pr-3 font-bold text-slate-800">
        {jogador.username}
        {ehVoce && <span className="ml-2 text-xs font-bold text-red-600">(você)</span>}
      </td>
      <td className={celula('especies')}>
        {jogador.especies}/{TOTAL_POKEMON}
      </td>
      <td className={celula('insignias')}>
        {jogador.insignias}/{totalGinasios}
      </td>
      <td className={celula('vitorias')}>{jogador.vitorias}</td>
      <td className="py-2 text-slate-700">{jogador.vitorias_elite}</td>
    </tr>
  )
}

export default async function PaginaRanking({ searchParams }) {
  const params = await searchParams
  const ordemBruta = String(params.ordem ?? '')
  const ordem = ORDENS.some((o) => o.valor === ordemBruta) ? ordemBruta : 'especies'

  const { supabase, user } = await exigirInicial()

  // Critério escolhido primeiro; os demais desempatam.
  const criterios = [ordem, ...ORDENS.map((o) => o.valor).filter((v) => v !== ordem)]
  let consulta = supabase
    .from('ranking_jogadores')
    .select('user_id, username, vitorias, vitorias_elite, insignias, especies')
    .gt('especies', 0)
  for (const c of criterios) consulta = consulta.order(c, { ascending: false })
  consulta = consulta.order('username', { ascending: true }).limit(LIMITE_RANKING)

  const [{ data, error }, { count: totalGinasios }] = await Promise.all([
    consulta,
    supabase.from('gyms').select('id', { count: 'exact', head: true }).eq('kind', 'gym'),
  ])

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Não foi possível carregar o ranking: {error.message}. Confira se a view{' '}
        <code>ranking_jogadores</code> foi criada (arquivo <code>sql/ranking.sql</code>).
      </p>
    )
  }

  const jogadores = data ?? []

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-slate-600">Ordenar por:</span>
        {ORDENS.map((o) => (
          <Link
            key={o.valor}
            href={`/ranking?ordem=${o.valor}`}
            className={
              'rounded-full px-3 py-1 text-sm font-bold transition ' +
              (ordem === o.valor
                ? 'bg-yellow-400 text-red-800'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100')
            }
          >
            {o.rotulo}
          </Link>
        ))}
      </div>

      {jogadores.length === 0 ? (
        <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
          Ainda não há jogadores no ranking.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Jogador</th>
                <th className="py-2 pr-3">Espécies</th>
                <th className="py-2 pr-3">Insígnias</th>
                <th className="py-2 pr-3">Vitórias (runs)</th>
                <th className="py-2">Elite 4</th>
              </tr>
            </thead>
            <tbody>
              {jogadores.map((j, i) => (
                <LinhaRanking
                  key={j.user_id}
                  posicao={i + 1}
                  jogador={j}
                  totalGinasios={totalGinasios ?? 0}
                  ordem={ordem}
                  ehVoce={j.user_id === user.id}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-xs text-slate-500">
        Vitórias em runs contam só runs normais com o chefe derrotado; as vitórias na Elite 4 ficam
        em coluna separada. Mostrando até {LIMITE_RANKING} jogadores.
      </p>
    </div>
  )
}