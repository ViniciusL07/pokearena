import { createClient } from '@/lib/supabase/server'

const TTL_MS = 10_000

let cacheConfig = { dados: null, expira: 0 }
let cacheItens = { dados: null, expira: 0 }

// Retorna { npcs_per_run: 5, xp_curve_base: 4, ... }
export async function getConfig() {
  if (cacheConfig.dados && Date.now() < cacheConfig.expira) return cacheConfig.dados

  const supabase = await createClient()
  const { data, error } = await supabase.from('game_config').select('key, value')
  if (error) throw new Error(`Erro ao ler game_config: ${error.message}`)

  const dados = Object.fromEntries((data ?? []).map((l) => [l.key, Number(l.value)]))
  // Não guarda cache vazio (ex.: consulta sem login, bloqueada pela RLS).
  if (Object.keys(dados).length > 0) {
    cacheConfig = { dados, expira: Date.now() + TTL_MS }
  }
  return dados
}

// Um valor específico; falha com mensagem clara se a chave não existir.
export async function getNumero(chave) {
  const config = await getConfig()
  if (!(chave in config)) {
    throw new Error(`Chave "${chave}" não encontrada em game_config (usuário logado?).`)
  }
  return config[chave]
}

// Lista de itens (bolas e doces) ordenada por sort_order.
export async function getItens() {
  if (cacheItens.dados && Date.now() < cacheItens.expira) return cacheItens.dados

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('items')
    .select('key, name, kind, price, value, sort_order')
    .order('sort_order', { ascending: true })
  if (error) throw new Error(`Erro ao ler items: ${error.message}`)

  const dados = data ?? []
  if (dados.length > 0) cacheItens = { dados, expira: Date.now() + TTL_MS }
  return dados
}

// Mapa { ball_normal: {...}, candy_large: {...} } para busca por chave.
export async function getItensPorChave() {
  const itens = await getItens()
  return Object.fromEntries(itens.map((i) => [i.key, i]))
}

// Chamar após o admin salvar config/itens, para refletir na hora.
export function limparCacheConfig() {
  cacheConfig = { dados: null, expira: 0 }
  cacheItens = { dados: null, expira: 0 }
}