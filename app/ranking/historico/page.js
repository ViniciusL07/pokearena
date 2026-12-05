import Link from 'next/link'
import { redirect } from 'next/navigation'
import { exigirInicial } from '@/lib/jogo'
import { TOTAL_POKEMON } from '@/lib/pokemon'

export const metadata = { title: 'Histórico | PokéArena' }

// Tamanho da página do histórico (paginação da tela, não é número do jogo).
const POR_PAGINA = 15

const STATUS = { active: 'Em andamento', capture: 'Aguardando captura', finished: 'Encerrada' }

function formatarData(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })
}

function rotuloDesafio(run, ginasios) {
  if (run.kind === 'elite4') return 'Elite 4'
  if (run.kind === 'gym') return `Ginásio: ${ginasios[run.gym_id] ?? run.gym_id}`
  return 'Run normal'
}

function descricaoLutas(run) {
  if (run.result === 'win') return `Todas as ${run.total_npcs} lutas vencidas`
  const atual = Math.min(run.npc_index + 1, run.total_npcs)
  return run.result === 'loss'
    ? `Caiu na luta ${atual}/${run.total_npcs}`
    : `Luta atual: ${atual}/${run.total_npcs}`
}

function ResultadoRun({ resultado, status }) {
  if (resultado === 'win') {
    return <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">Vitória</span>
  }
  if (resultado === 'loss') {
    return <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">Derrota</span>
  }
  return (
    <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-bold text-yellow-800">
      {STATUS[status] ?? status}
    </span>
  )
}

function CartaoResumo({ rotulo, valor }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
      <p className="text-2xl font-extrabold text-red-600">{valor}</p>
      <p className="text-xs text-slate-500">{rotulo}</p>
    </div>
  )
}

function CartaoRun({ run, desafio, time }) {
  const aberta = run.status !== 'finished'
  const derrotados = run.defeated ?? []
  const capturados = derrotados.filter((d) => d.capturado).length

  return (
    <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-extrabold text-slate-800">{desafio}</h2>
        <ResultadoRun resultado={run.result} status={run.status} />
        {run.result && aberta && (
          <span className="text-xs text-slate-500">({STATUS[run.status]})</span>
        )}
        <span className="ml-auto text-xs text-slate-500">{formatarData(run.created_at)}</span>
      </div>
      <p className="text-sm text-slate-600">
        Time: <strong>{time ?? 'time excluído'}</strong> · {descricaoLutas(run)}
      </p>
      <p className="text-sm text-slate-600">
        {run.xp_earned} XP por Pokémon · ₽ {Number(run.money_earned).toLocaleString('pt-BR')}
        {run.kind === 'normal' && (
          <>
            {' '}
            · {derrotados.length} derrotados, {capturados} capturados
          </>
        )}
      </p>
      {aberta && (
        <Link href="/run" className="mt-1 text-sm font-bold text-red-600 hover:underline">
          Continuar esta run →
        </Link>
      )}
    </div>
  )
}

export default async function PaginaHistorico({ searchParams }) {
  const params = await searchParams
  const pagina = Math.max(1, parseInt(String(params.pagina ?? '1'), 10) || 1)
  const de = (pagina - 1) * POR_PAGINA

  const { supabase, user } = await exigirInicial()

  const { data: runs, count, error } = await supabase
    .from('runs')
    .select(
      'id, team_id, kind, gym_id, status, result, npc_index, total_npcs, xp_earned, money_earned, defeated, created_at',
      { count: 'exact' }
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(de, de + POR_PAGINA - 1)

  // Página além do fim: volta para a primeira.
  if (error && pagina > 1) redirect('/ranking/historico')
  if (error) {
    return <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">Erro: {error.message}</p>
  }

  const lista = runs ?? []
  const idsTimes = [...new Set(lista.map((r) => r.team_id).filter(Boolean))]
  const [{ data: times }, { data: ginasios }, { data: resumo }, { count: totalGinasios }] =
    await Promise.all([
      idsTimes.length > 0
        ? supabase.from('teams').select('id, name').in('id', idsTimes)
        : { data: [] },
      supabase.from('gyms').select('id, name'),
      supabase
        .from('ranking_jogadores')
        .select('vitorias, vitorias_elite, insignias, especies')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase.from('gyms').select('id', { count: 'exact', head: true }).eq('kind', 'gym'),
    ])

  const nomesTimes = Object.fromEntries((times ?? []).map((t) => [t.id, t.name]))
  const nomesGinasios = Object.fromEntries((ginasios ?? []).map((g) => [g.id, g.name]))
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA))

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <CartaoResumo rotulo="Runs feitas" valor={count ?? 0} />
        <CartaoResumo rotulo="Vitórias em runs" valor={resumo?.vitorias ?? 0} />
        <CartaoResumo rotulo="Insígnias" valor={`${resumo?.insignias ?? 0}/${totalGinasios ?? 0}`} />
        <CartaoResumo rotulo="Espécies" valor={`${resumo?.especies ?? 0}/${TOTAL_POKEMON}`} />
      </div>

      {lista.length === 0 ? (
        <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
          Você ainda não fez nenhuma run.{' '}
          <Link href="/run" className="font-bold text-red-600 hover:underline">
            Começar agora
          </Link>
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {lista.map((r) => (
            <CartaoRun
              key={r.id}
              run={r}
              desafio={rotuloDesafio(r, nomesGinasios)}
              time={nomesTimes[r.team_id]}
            />
          ))}
        </div>
      )}

      {totalPaginas > 1 && (
        <div className="flex items-center justify-between text-sm">
          {pagina > 1 ? (
            <Link
              href={`/ranking/historico?pagina=${pagina - 1}`}
              className="font-bold text-red-600 hover:underline"
            >
              ← Mais recentes
            </Link>
          ) : (
            <span />
          )}
          <span className="text-slate-500">
            Página {pagina} de {totalPaginas}
          </span>
          {pagina < totalPaginas ? (
            <Link
              href={`/ranking/historico?pagina=${pagina + 1}`}
              className="font-bold text-red-600 hover:underline"
            >
              Mais antigas →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </div>
  )
}