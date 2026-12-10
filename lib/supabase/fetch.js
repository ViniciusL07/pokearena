// fetch com poucas tentativas para falhas de rede passageiras (Supabase).
const CONEXAO = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT'])
const SO_LEITURA = new Set(['ECONNRESET', 'UND_ERR_SOCKET'])
const ESPERAS_MS = [300, 900]

export async function fetchComTentativas(input, init) {
  const metodo = String(init?.method ?? input?.method ?? 'GET').toUpperCase()
  const leitura = metodo === 'GET' || metodo === 'HEAD'

  for (let tentativa = 0; ; tentativa++) {
    try {
      return await fetch(input, init)
    } catch (e) {
      const codigo = e?.cause?.code
      const repetir =
        e?.name !== 'AbortError' &&
        (CONEXAO.has(codigo) || (leitura && (SO_LEITURA.has(codigo) || e instanceof TypeError)))
      if (!repetir || tentativa >= ESPERAS_MS.length) throw e
      await new Promise((r) => setTimeout(r, ESPERAS_MS[tentativa]))
    }
  }
}