import Loja from '@/components/loja/Loja'
import { getItens } from '@/lib/config'
import { exigirInicial } from '@/lib/jogo'

export const metadata = { title: 'Loja | PokéArena' }

export default async function PaginaLoja() {
  const { supabase, user } = await exigirInicial()

  const [itens, { data: perfil }, { data: inventario }, { data: runs }] = await Promise.all([
    getItens(),
    supabase.from('profiles').select('money').eq('id', user.id).single(),
    supabase.from('inventory').select('item_key, quantity').eq('user_id', user.id),
    supabase
      .from('runs')
      .select('id')
      .eq('user_id', user.id)
      .in('status', ['active', 'capture'])
      .limit(1),
  ])

  const quantidades = Object.fromEntries((inventario ?? []).map((i) => [i.item_key, i.quantity]))
  const lista = itens.map((i) => ({
    key: i.key,
    nome: i.name,
    tipo: i.kind,
    preco: i.price,
    valor: Number(i.value),
  }))

  return (
    <section>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Loja</h1>
      <p className="mb-4 text-sm text-slate-600">
        Compre bolas (usadas na captura) e doces (aumentam o XP de uma run).
      </p>
      <Loja
        itens={lista}
        dinheiroInicial={perfil?.money ?? 0}
        quantidadesIniciais={quantidades}
        bloqueada={Boolean(runs?.length)}
      />
    </section>
  )
}