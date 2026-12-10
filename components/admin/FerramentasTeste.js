'use client'

import { useState } from 'react'
import {
  darDinheiro,
  darInsignias,
  definirNivel,
  definirSinergia,
  liberarPokemon,
  resetarProgresso,
  sincronizarPokedex,
} from '@/app/actions/admin'
import MensagemAdmin from '@/components/admin/MensagemAdmin'
import { nomeBonito } from '@/lib/pokemon'

function Bloco({ titulo, descricao, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-extrabold text-slate-800">{titulo}</h2>
      {descricao && <p className="mb-3 text-sm text-slate-500">{descricao}</p>}
      <div className="flex flex-wrap items-end gap-2">{children}</div>
    </section>
  )
}

const classeInput =
  'rounded-md border border-slate-300 px-3 py-2 text-base focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200'
const classeBotao =
  'rounded-lg bg-red-600 px-4 py-2 font-bold text-white hover:bg-red-500 disabled:opacity-60'

export default function FerramentasTeste({
  dinheiro,
  sinergia,
  sinergiaMaxima,
  nivelMaximo,
  meusPokemon,
  especies,
  ginasios,
  times,
}) {
  const [quantia, setQuantia] = useState('1000')
  const [novaSinergia, setNovaSinergia] = useState(String(sinergia))
  const [ownedId, setOwnedId] = useState(meusPokemon[0]?.id ?? '')
  const [nivel, setNivel] = useState('10')
  const [alvoLiberar, setAlvoLiberar] = useState('todos')
  const [alvoInsignia, setAlvoInsignia] = useState('todas')
  const [confirmacao, setConfirmacao] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)
  const [timeSinergia, setTimeSinergia] = useState('todos')

  async function executar(acao, textoOk) {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await acao()
      setMensagem(
        resultado?.erro
          ? { tipo: 'erro', texto: resultado.erro }
          : { tipo: 'ok', texto: textoOk }
      )
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão ou tempo esgotado. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-20 z-40 flex flex-col gap-2">
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-sm">
          Dinheiro: <strong>₽ {Number(dinheiro).toLocaleString('pt-BR')}</strong> · Sinergia (maior time):{' '}
          <strong>
            {sinergia}/{sinergiaMaxima}
          </strong>
        </p>
        <MensagemAdmin mensagem={mensagem} />
      </div>

      <Bloco titulo="Dar dinheiro" descricao="Soma ao seu saldo (1 a 1.000.000).">
        <input
          type="number"
          min="1"
          value={quantia}
          onChange={(e) => setQuantia(e.target.value)}
          className={classeInput + ' w-40'}
        />
        <button
          type="button"
          disabled={isLoading}
          onClick={() => executar(() => darDinheiro(quantia), 'Dinheiro adicionado!')}
          className={classeBotao}
        >
          Dar dinheiro
        </button>
      </Bloco>

      <Bloco
        titulo="Definir sinergia do time"
        descricao={`De 0 a ${sinergiaMaxima}. Escolha um time ou todos os seus times.`}
      >
        <select
          value={timeSinergia}
          onChange={(e) => setTimeSinergia(e.target.value)}
          className={classeInput}
        >
          <option value="todos">Todos os meus times</option>
          {times.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome} (sinergia {t.sinergia})
            </option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          max={sinergiaMaxima}
          value={novaSinergia}
          onChange={(e) => setNovaSinergia(e.target.value)}
          className={classeInput + ' w-28'}
        />
        <button
          type="button"
          disabled={isLoading}
          onClick={() =>
            executar(() => definirSinergia(novaSinergia, timeSinergia), 'Sinergia atualizada!')
          }
          className={classeBotao}
        >
          Definir
        </button>
      </Bloco>

      <Bloco
        titulo="Definir nível de um Pokémon"
        descricao={`De 1 a ${nivelMaximo}. O XP do nível volta a zero e a evolução não é disparada.`}
      >
        <select value={ownedId} onChange={(e) => setOwnedId(e.target.value)} className={classeInput}>
          {meusPokemon.map((p) => (
            <option key={p.id} value={p.id}>
              {nomeBonito(p.nome)} (Nv. {p.nivel})
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          max={nivelMaximo}
          value={nivel}
          onChange={(e) => setNivel(e.target.value)}
          className={classeInput + ' w-28'}
        />
        <button
          type="button"
          disabled={isLoading || !ownedId}
          onClick={() => executar(() => definirNivel(ownedId, nivel), 'Nível atualizado!')}
          className={classeBotao}
        >
          Definir nível
        </button>
      </Bloco>

      <Bloco
        titulo="Liberar Pokémon"
        descricao="Cria o Pokémon (e registra na Pokédex). 'Todos' libera só as espécies que você ainda não tem e pode levar alguns segundos."
      >
        <select
          value={alvoLiberar}
          onChange={(e) => setAlvoLiberar(e.target.value)}
          className={classeInput}
        >
          <option value="todos">Todos os 151</option>
          {especies.map((p) => (
            <option key={p.id} value={p.id}>
              #{String(p.id).padStart(3, '0')} {nomeBonito(p.nome)}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={isLoading}
          onClick={() => executar(() => liberarPokemon(alvoLiberar), 'Pokémon liberado(s)!')}
          className={classeBotao}
        >
          {isLoading ? 'Aguarde...' : 'Liberar'}
        </button>
      </Bloco>

      <Bloco
        titulo="Completar a Pokédex pelas evoluções"
        descricao="Registra as formas anteriores de todos os Pokémon que você tem (ex.: tem Gengar, libera Gastly e Haunter). Não cria Pokémon."
      >
        <button
          type="button"
          disabled={isLoading}
          onClick={() => executar(() => sincronizarPokedex(), 'Pokédex completada!')}
          className={classeBotao}
        >
          Completar
        </button>
      </Bloco>

      <Bloco titulo="Dar insígnias" descricao="Registra a(s) insígnia(s) em user_badges.">
        <select
          value={alvoInsignia}
          onChange={(e) => setAlvoInsignia(e.target.value)}
          className={classeInput}
        >
          <option value="todas">Todas as insígnias</option>
          {ginasios.map((g) => (
            <option key={g.id} value={g.id}>
              {g.id}. {g.badge_name || g.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={isLoading}
          onClick={() => executar(() => darInsignias(alvoInsignia), 'Insígnia(s) concedida(s)!')}
          className={classeBotao}
        >
          Dar
        </button>
      </Bloco>

      <section className="rounded-xl border border-red-300 bg-red-50 p-4 shadow-sm">
        <h2 className="text-lg font-extrabold text-red-700">Resetar meu progresso</h2>
        <p className="mb-3 text-sm text-red-700">
          Apaga seus Pokémon, times, runs, inventário, Pokédex e insígnias, e zera dinheiro e
          sinergia. Você voltará à escolha do inicial.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <input
            type="text"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            placeholder="Digite RESETAR"
            className={classeInput + ' w-48'}
          />
          <button
            type="button"
            disabled={isLoading || confirmacao !== 'RESETAR'}
            onClick={() => executar(() => resetarProgresso(confirmacao), 'Progresso resetado!')}
            className="rounded-lg bg-red-700 px-4 py-2 font-bold text-white hover:bg-red-600 disabled:opacity-50"
          >
            Resetar
          </button>
        </div>
      </section>
    </div>
  )
}