import LojaTutores from '@/components/loja/LojaTutores'
import { contarInsignias } from '@/lib/elite'
import { exigirInicial } from '@/lib/jogo'
import { detalhesDosGolpesTm } from '@/lib/tms'

export const metadata = { title: 'Loja de Tutores | PokéArena' }

export default async function PaginaLojaTutores() {
  const { supabase, user } = await exigirInicial()

  const [
    { data: catalogo, error },
    { data: minhas },
    { data: perfil },
    { data: runs },
    { count: especies },
    insignias,
  ] = await Promise.all([
    supabase
      .from('tutor_catalog')
      .select('move_key, price, min_species, min_badges')
      .order('sort_order', { ascending: true }),
    supabase.from('user_tutors').select('move_key').eq('user_id', user.id),
    supabase.from('profiles').select('money').eq('id', user.id).single(),
    supabase
      .from('runs')
      .select('id')
      .eq('user_id', user.id)
      .in('status', ['active', 'capture'])
      .limit(1),
    supabase
      .from('pokedex_entries')
      .select('pokemon_id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    contarInsignias(supabase, user.id),
  ])

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Erro: {error.message}. Confira se <code>sql/status_hm_tutores.sql</code> foi executado.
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

  const tutores = (catalogo ?? []).map((c) => ({
    ...detalhes[c.move_key],
    preco: c.price,
    minEspecies: c.min_species,
    minInsignias: c.min_badges,
  }))

  return (
    <section>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Move Tutors</h1>
      <p className="mb-4 text-sm text-slate-600">
        Cada golpe é comprado uma vez e vale para todos os seus Pokémon compatíveis, mas exige
        espécies na Pokédex e insígnias. Depois de comprar, equipe em <strong>Meus Pokémon</strong>.
      </p>
      <LojaTutores
        tutores={tutores}
        dinheiroInicial={perfil?.money ?? 0}
        possuidosIniciais={(minhas ?? []).map((m) => m.move_key)}
        especies={especies ?? 0}
        insignias={insignias.conquistadas}
        bloqueada={Boolean(runs?.length)}
      />
    </section>
  )
}