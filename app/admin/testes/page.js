import FerramentasTeste from '@/components/admin/FerramentasTeste'
import { exigirAdmin } from '@/lib/auth'
import { getConfig } from '@/lib/config'
import { listarPokemon } from '@/lib/pokemon'

export const metadata = { title: 'Ferramentas de teste | Admin' }

export default async function PaginaTestes() {
  const { supabase, user } = await exigirAdmin()

  const [{ data: perfil }, { data: donos }, { data: ginasios }, cfg, lista] = await Promise.all([
    supabase.from('profiles').select('money').eq('id', user.id).single(),
    supabase
      .from('owned_pokemon')
      .select('id, pokemon_id, level')
      .eq('user_id', user.id)
      .order('level', { ascending: false }),
    supabase
      .from('gyms')
      .select('id, name, badge_name')
      .eq('kind', 'gym')
      .order('id', { ascending: true }),
    getConfig(),
    listarPokemon(),
  ])

  const { data: timesDb } = await supabase
    .from('teams')
    .select('id, name, synergy_points')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
  const times = (timesDb ?? []).map((t) => ({ id: t.id, nome: t.name, sinergia: t.synergy_points }))
  const sinergia = Math.max(0, ...times.map((t) => t.sinergia))

  const nomes = Object.fromEntries(lista.map((p) => [p.id, p.nome]))
  const meusPokemon = (donos ?? []).map((p) => ({
    id: String(p.id),
    nome: nomes[p.pokemon_id] ?? '?',
    nivel: p.level,
  }))

  return (
    <FerramentasTeste
      dinheiro={perfil?.money ?? 0}
      sinergia={sinergia}
      sinergiaMaxima={cfg.synergy_max}
      nivelMaximo={cfg.max_level}
      meusPokemon={meusPokemon}
      especies={lista}
      ginasios={ginasios ?? []}
      times={times}
    />
  )
}