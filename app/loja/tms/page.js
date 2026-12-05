import LojaTms from '@/components/loja/LojaTms'
import { exigirInicial } from '@/lib/jogo'
import { detalhesDosGolpesTm } from '@/lib/tms'

export const metadata = { title: 'Loja de TMs | PokéArena' }

export default async function PaginaLojaTms() {
  const { supabase, user } = await exigirInicial()

  const [{ data: catalogo, error }, { data: minhas }, { data: perfil }, { data: runs }] =
    await Promise.all([
      supabase
        .from('tm_catalog')
        .select('tm_number, move_key, price')
        .order('tm_number', { ascending: true }),
      supabase.from('user_tms').select('tm_number').eq('user_id', user.id),
      supabase.from('profiles').select('money').eq('id', user.id).single(),
      supabase
        .from('runs')
        .select('id')
        .eq('user_id', user.id)
        .in('status', ['active', 'capture'])
        .limit(1),
    ])

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Erro: {error.message}. Confira se o arquivo <code>sql/tms.sql</code> foi executado.
      </p>
    )
  }

  let detalhes
  try {
    detalhes = await detalhesDosGolpesTm((catalogo ?? []).map((c) => c.move_key))
  } catch {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Não foi possível consultar a PokéAPI agora. Tente novamente em instantes.
      </p>
    )
  }

  const tms = (catalogo ?? []).map((c) => ({
    ...detalhes[c.move_key],
    tm: c.tm_number,
    preco: c.price,
  }))

  return (
    <section>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Loja de TMs</h1>
      <p className="mb-4 text-sm text-slate-600">
        Cada TM é comprada uma vez e vale para todos os seus Pokémon compatíveis. Depois de comprar,
        equipe o golpe em <strong>Meus Pokémon</strong>.
      </p>
      <LojaTms
        tms={tms}
        dinheiroInicial={perfil?.money ?? 0}
        possuidasIniciais={(minhas ?? []).map((m) => Number(m.tm_number))}
        bloqueada={Boolean(runs?.length)}
      />
    </section>
  )
}