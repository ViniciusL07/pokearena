'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useCallback, useRef, useState } from 'react'
import {
  desistirRun,
  escolherEvolucao,
  escolherGolpe,
  executarTurno,
  finalizarRun,
  proximoNpc,
  trocarPokemon,
} from '@/app/actions/run'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { urlSprite } from '@/lib/pokemon'
import { impasse } from '@/lib/batalha'
import { efeitosDoGolpe } from '@/lib/golpes'
import { ROTULO_STATUS } from '@/lib/status'

const CATEGORIAS = { physical: 'Físico', special: 'Especial', status: 'Status' }

const MAX_GOLPES = 4

// Tempo (ms) entre um acerto e outro na animação (é só visual, não é regra do jogo).
const ATRASO_ACERTO_MS = 800
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function CartaoNovoGolpe({ pendente, aoEscolher, desabilitado }) {
  const { golpe, atuais } = pendente
  const cheio = atuais.length >= MAX_GOLPES
  const classeBotao =
    'flex items-center justify-between gap-2 rounded-lg border border-blue-300 bg-white px-3 py-2 text-left text-sm shadow-sm hover:bg-blue-100 disabled:opacity-50'

  return (
    <div className="rounded-xl border border-blue-300 bg-blue-50 p-4">
      <h2 className="font-extrabold text-blue-900">
        {pendente.nome} pode aprender {golpe.nome}!
      </h2>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-blue-900">
        <EtiquetaTipo tipo={golpe.tipo} />
        {CATEGORIAS[golpe.categoria] ?? golpe.categoria} · {golpe.poder != null ? `Poder ${golpe.poder}` : 'Status'} · nível {golpe.nivel}
      </p>

      {cheio ? (
        <>
          <p className="mt-3 text-sm font-medium text-blue-900">
            Ele já sabe {MAX_GOLPES} golpes. Qual deles esquecer?
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {atuais.map((a) => (
              <button
                key={a.chave}
                type="button"
                disabled={desabilitado}
                onClick={() => aoEscolher(pendente.ownedId, golpe.chave, 'substituir', a.chave)}
                className={classeBotao}
              >
                <span>
                  Esquecer <strong>{a.nome}</strong>
                  <span className="block text-xs text-slate-500">{a.poder != null ? `Poder ${a.poder}` : 'Status'}</span>
                </span>
                <EtiquetaTipo tipo={a.tipo} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <button
          type="button"
          disabled={desabilitado}
          onClick={() => aoEscolher(pendente.ownedId, golpe.chave, 'equipar', null)}
          className={classeBotao + ' mt-3'}
        >
          Equipar {golpe.nome}
        </button>
      )}

      <button
        type="button"
        disabled={desabilitado}
        onClick={() => aoEscolher(pendente.ownedId, golpe.chave, 'ignorar', null)}
        className="mt-3 block text-sm font-medium text-blue-800 hover:underline disabled:opacity-50"
      >
        Não aprender {golpe.nome}
      </button>
    </div>
  )
}

function BarraHp({ hp, hpMax }) {
  const pct = hpMax > 0 ? Math.max(0, Math.min(100, (hp / hpMax) * 100)) : 0
  const cor = pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-yellow-400' : 'bg-red-500'
  return (
    <div>
      <div className="h-3 overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-500 ${cor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-0.5 text-right text-xs text-slate-500">
        {hp}/{hpMax} HP
      </p>
    </div>
  )
}

function PontosTime({ time, ativo }) {
  return (
    <div className="flex gap-1">
      {time.map((p, i) => (
        <span
          key={`${p.pokemonId}-${i}`}
          title={p.nome}
          className={
            'h-3 w-3 rounded-full border ' +
            (p.hp <= 0
              ? 'border-slate-400 bg-slate-300'
              : i === ativo
                ? 'border-red-700 bg-red-500'
                : 'border-green-700 bg-green-500')
          }
        />
      ))}
    </div>
  )
}

function PainelTroca({ time, ativo, aoTrocar, desabilitado }) {
  return (
    <div className="mt-4">
      <h2 className="text-lg font-extrabold text-slate-800">Trocar de Pokémon</h2>
      <p className="mb-2 text-xs text-slate-500">
        Trocar gasta o turno: o inimigo ataca quem entra.
      </p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {time.map((p, i) => {
          const emCampo = i === ativo
          const caido = p.hp <= 0
          const pct = p.hpMax > 0 ? Math.max(0, Math.min(100, (p.hp / p.hpMax) * 100)) : 0
          return (
            <button
              key={`${String(p.ownedId)}-${i}`}
              type="button"
              disabled={desabilitado || emCampo || caido}
              onClick={() => aoTrocar(i)}
              className={
                'flex items-center gap-2 rounded-lg border px-2 py-2 text-left shadow-sm transition disabled:cursor-not-allowed ' +
                (emCampo
                  ? 'border-blue-400 bg-blue-50'
                  : caido
                    ? 'border-slate-200 bg-slate-100 opacity-60'
                    : 'border-slate-300 bg-white hover:border-red-400 hover:bg-red-50')
              }
            >
              <Image src={urlSprite(p.pokemonId)} alt="" width={48} height={48} />
              <span className="flex-1">
                <span className="block text-sm font-bold text-slate-800">
                  {p.nome} <span className="font-normal text-slate-500">Nv. {p.nivel}</span>
                </span>
                <span className="block h-2 overflow-hidden rounded-full bg-slate-200">
                  <span
                    className={
                      'block h-full rounded-full ' +
                      (pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-yellow-400' : 'bg-red-500')
                    }
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="text-xs text-slate-500">
                  {emCampo ? 'Em campo' : caido ? 'Desmaiado' : `${p.hp}/${p.hpMax} HP`}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const PainelCombatente = memo(function PainelCombatente({ combatente, time, ativo, inimigo }) {
  return (
    <div
      className={
        'flex items-center gap-3 rounded-xl border p-3 shadow-sm ' +
        (inimigo ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-50')
      }
    >
      <Image src={urlSprite(combatente.pokemonId)} alt={combatente.nome} width={96} height={96} />
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold text-slate-800">{combatente.nome}</span>
          <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-red-800">
            Nv. {combatente.nivel}
          </span>
          {combatente.tipos.map((t) => (
            <EtiquetaTipo key={t} tipo={t} />
          ))}

          {combatente.carga && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
              {combatente.invulneravel ? 'fora de alcance' : 'carregando'}
            </span>
          )}
          {combatente.recarga && (
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800">
              recarregando
            </span>
          )}
          {combatente.status && (
            <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-xs font-bold text-fuchsia-800">
              {ROTULO_STATUS[combatente.status]}
            </span>
          )}
          {combatente.confuso > 0 && (
            <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-xs font-bold text-fuchsia-800">
              confuso
            </span>
          )}
        </div>
        <div className="my-1">
          <BarraHp hp={combatente.hp} hpMax={combatente.hpMax} />
        </div>
        <PontosTime time={time} ativo={ativo} />
      </div>
    </div>
  )
})

export default function TelaBatalha({ runId, estadoInicial, runInicial }) {
  const router = useRouter()
  const [estado, setEstado] = useState(estadoInicial)
  const [run, setRun] = useState(runInicial)
  const [isLoading, setIsLoading] = useState(false)
  const [erro, setErro] = useState('')
  const [vista, setVista] = useState(null) // quadro da animação (null = mostra o estado real)
  const estadoRef = useRef(estadoInicial)
  estadoRef.current = estado

  // Toca os passos do turno: cada acerto/dano de status atualiza a barra de HP com atraso.
  const tocarPassos = useCallback(async (antes, depois) => {
    const quadro = structuredClone(antes)
    for (const p of depois.passos) {
      const lista = p.lado === 'j' ? quadro.jogador : quadro.inimigo
      if (lista[p.idx]) lista[p.idx].hp = p.hp
      if (p.lado === 'j') quadro.ativoJ = p.idx
      else quadro.ativoI = p.idx
      quadro.log = (depois.log ?? []).slice(0, p.logAte)
      setVista(structuredClone(quadro))
      await esperar(ATRASO_ACERTO_MS)
    }
  }, [])

  const chamar = useCallback(
    async (acao, { animar = false } = {}) => {
      setErro('')
      setIsLoading(true)
      try {
        const antes = estadoRef.current
        const r = await acao()
        if (animar && !r?.erro && r?.estado?.animar && r.estado.passos?.length) {
          await tocarPassos(antes, r.estado)
        }
        if (r?.estado) setEstado(r.estado)
        if (r?.run) setRun(r.run)
        if (r?.erro) setErro(r.erro)
        return r
      } catch {
        setErro('Falha de conexão ou tempo esgotado. Tente novamente.')
        return null
      } finally {
        setVista(null)
        setIsLoading(false)
      }
    },
    [tocarPassos]
  )

  const jogar = useCallback(
    (chave) => chamar(() => executarTurno(runId, estado.versao, chave), { animar: true }),
    [chamar, runId, estado.versao]
  )

  const continuar = useCallback(
    () => chamar(() => proximoNpc(runId, estado.versao)),
    [chamar, runId, estado.versao]
  )

  const evoluir = useCallback(
    (ownedId, especieId) =>
      chamar(() => escolherEvolucao(runId, estado.versao, ownedId, especieId)),
    [chamar, runId, estado.versao]
  )

  const aprender = useCallback(
    (ownedId, chaveNova, decisao, chaveSubstituida) =>
      chamar(() => escolherGolpe(runId, estado.versao, ownedId, chaveNova, decisao, chaveSubstituida)),
    [chamar, runId, estado.versao]
  )

  const trocar = useCallback(
    (indice) => chamar(() => trocarPokemon(runId, estado.versao, indice), { animar: true }),
    [chamar, runId, estado.versao]
  )

  async function desistir() {
    if (!window.confirm('Desistir da run? Você mantém o XP e o dinheiro já ganhos.')) return
    await chamar(() => desistirRun(runId, estado.versao))
  }

  async function encerrar() {
    if (!window.confirm('Encerrar a run sem capturar os Pokémon derrotados?')) return
    const r = await chamar(() => finalizarRun(runId))
    if (r?.ok) {
      router.push(r.zerado ? '/jogo-zerado' : '/run')
      router.refresh()
    }
  }

  async function concluirGinasio() {
    const r = await chamar(() => finalizarRun(runId))
    if (r?.ok) {
      router.push(run.kind === 'elite4' ? '/elite-quatro' : '/ginasios')
      router.refresh()
    }
  }

  const exibido = vista ?? estado
  const jogadorAtivo = exibido.jogador[exibido.ativoJ]
  const inimigoAtivo = exibido.inimigo[exibido.ativoI]
  const emImpasse =
    estado.fase === 'luta' &&
    !jogadorAtivo.carga &&
    !jogadorAtivo.recarga &&
    !inimigoAtivo.carga &&
    !inimigoAtivo.recarga &&
    impasse(jogadorAtivo, inimigoAtivo)
  const pendentes = estado.pendentes ?? []
  const golpesPendentes = estado.golpesPendentes ?? []
  // Um golpe por Pokémon de cada vez (a lista de golpes atuais muda a cada escolha).
  const golpesVisiveis = golpesPendentes.filter(
    (p, i, lista) => lista.findIndex((q) => String(q.ownedId) === String(p.ownedId)) === i
  )
  const npcAtual = Math.min(run.npc_index + 1, run.total_npcs)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-red-600">
          {estado.rotulo ?? (estado.chefe ? 'Chefe final' : estado.npcNome)}{' '}
          <span className="text-base font-medium text-slate-500">
            (luta {npcAtual}/{run.total_npcs}, Nv. {estado.npcNivel})
          </span>
        </h1>
        <p className="text-sm text-slate-600">
          XP da run: <strong>{run.xp_earned}</strong> · Dinheiro: <strong>₽ {run.money_earned}</strong>
          {run.candy_key && <span className="ml-2 rounded-full bg-pink-100 px-2 py-0.5 text-xs font-bold text-pink-700">doce ativo</span>}
        </p>
      </div>

      {estado.eventoLendario && estado.fase === 'luta' && (
        <p className="rounded-md bg-purple-50 px-3 py-2 text-sm font-bold text-purple-800">
          ★ Evento lendário: o chefe trouxe um Pokémon lendário! Ele pode ser capturado depois.
        </p>
      )}

      {/* Campo de batalha */}
      <div className="grid gap-3 md:grid-cols-2">
        <PainelCombatente
          combatente={inimigoAtivo}
          time={exibido.inimigo}
          ativo={exibido.ativoI}
          inimigo
        />
        <PainelCombatente
          combatente={jogadorAtivo}
          time={exibido.jogador}
          ativo={exibido.ativoJ}
          inimigo={false}
        />
      </div>

      {/* Log do último turno */}
      {exibido.log?.length > 0 && (
        <ul className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 shadow-sm">
          {exibido.log.map((linha, i) => (
            <li key={`${estado.versao}-${i}`}>{linha}</li>
          ))}
        </ul>
      )}

      {erro && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}

      {/* Fase: luta */}
      {estado.fase === 'luta' && (
        <div>
          <h2 className="mb-2 text-lg font-extrabold text-slate-800">
            Escolha o golpe de {jogadorAtivo.nome}
          </h2>
          {emImpasse && (
            <p className="mb-2 rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
              Nenhum dos dois consegue causar dano ao outro: neste turno os dois usam Struggle.
              Se preferir, troque de Pokémon.
            </p>
          )}
          {jogadorAtivo.carga || jogadorAtivo.recarga ? (
            <div className="rounded-lg border border-blue-300 bg-blue-50 p-3">
              <p className="mb-2 text-sm font-medium text-blue-900">
                {jogadorAtivo.recarga
                  ? `${jogadorAtivo.nome} precisa recarregar e não pode atacar neste turno.`
                  : `${jogadorAtivo.nome} está carregando um golpe e vai usá-lo agora.`}
              </p>
              <button
                type="button"
                onClick={() => jogar(jogadorAtivo.golpes[0].chave)}
                disabled={isLoading}
                className="rounded-lg bg-red-600 px-5 py-2 font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                Continuar
              </button>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {jogadorAtivo.golpes.map((g) => (
                <button
                  key={g.chave}
                  type="button"
                  onClick={() => jogar(g.chave)}
                  disabled={isLoading}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-3 text-left shadow-sm transition hover:border-red-400 hover:bg-red-50 disabled:opacity-50"
                >
                  <span>
                    <span className="block font-bold text-slate-800">{g.nome}</span>
                    <span className="text-xs text-slate-500">
                      {CATEGORIAS[g.categoria] ?? g.categoria} · {g.poder != null ? `Poder ${g.poder}` : 'Status'}
                      {efeitosDoGolpe(g) && <> · {efeitosDoGolpe(g)}</>}
                    </span>
                  </span>
                  <EtiquetaTipo tipo={g.tipo} />
                </button>
              ))}
            </div>
          )}

          {estado.jogador.length >= 2 && (
            <PainelTroca
              time={estado.jogador}
              ativo={estado.ativoJ}
              aoTrocar={trocar}
              desabilitado={isLoading}
            />
          )}

          <button
            type="button"
            onClick={desistir}
            disabled={isLoading}
            className="mt-4 text-sm font-medium text-slate-500 hover:text-red-600 hover:underline disabled:opacity-50"
          >
            Desistir da run
          </button>
        </div>
      )}

      {/* Recompensas (entre lutas ou ao fim com vitória) */}
      {estado.premio && (
        <div
          className={
            'rounded-xl border p-4 ' +
            (estado.premio.derrota
              ? 'border-blue-300 bg-blue-50'
              : 'border-green-300 bg-green-50')
          }
        >
          <h2
            className={
              'text-lg font-extrabold ' +
              (estado.premio.derrota ? 'text-blue-900' : 'text-green-800')
            }
          >
            {estado.premio.derrota
              ? 'Experiência da luta'
              : estado.rotulo
                ? `${estado.rotulo} derrotado!`
                : estado.chefe
                  ? 'Chefe derrotado!'
                  : `${estado.npcNome} derrotado!`}
          </h2>
          <p className={'text-sm ' + (estado.premio.derrota ? 'text-blue-900' : 'text-green-800')}>
            Você derrotou <strong>{estado.premio.inimigos ?? 0}</strong> Pokémon inimigo(s): XP base{' '}
            <strong>{estado.premio.xp}</strong> (cada Pokémon do time recebe um valor ajustado ao
            próprio nível)
            {estado.premio.bonusDoce > 0 && <> com +{estado.premio.bonusDoce}% do doce</>}
            {estado.premio.dinheiro > 0 && (
              <>
                {' '}
                e você recebeu <strong>₽ {estado.premio.dinheiro}</strong>
              </>
            )}
            .
          </p>
          {estado.premio.eventos.length > 0 && (
            <ul
              className={
                'mt-2 list-inside list-disc text-sm ' +
                (estado.premio.derrota ? 'text-blue-900' : 'text-green-900')
              }
            >
              {estado.premio.eventos.map((e, i) => (
                <li key={`${i}-${e}`}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Evoluções pendentes (mais de uma opção) */}
      {pendentes.map((p) => (
        <div key={String(p.ownedId)} className="rounded-xl border border-yellow-300 bg-yellow-50 p-4">
          <h2 className="font-extrabold text-yellow-900">{p.nome} pode evoluir! Escolha:</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {p.opcoes.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => evoluir(p.ownedId, o.id)}
                disabled={isLoading}
                className="flex items-center gap-1 rounded-lg border border-yellow-400 bg-white px-3 py-1 font-bold text-yellow-900 hover:bg-yellow-100 disabled:opacity-50"
              >
                <Image src={urlSprite(o.id)} alt="" width={40} height={40} />
                {o.nome}
              </button>
            ))}
          </div>
        </div>
      ))}

      {/* Golpes novos (equipar, substituir ou ignorar) */}
      {golpesVisiveis.map((p) => (
        <CartaoNovoGolpe
          key={`${String(p.ownedId)}-${p.golpe.chave}`}
          pendente={p}
          aoEscolher={aprender}
          desabilitado={isLoading}
        />
      ))}

      {/* Fase: entre lutas */}
      {estado.fase === 'entre' && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={continuar}
            disabled={isLoading || pendentes.length > 0 || golpesPendentes.length > 0}
            className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-500 disabled:opacity-50"
          >
            {isLoading ? 'Preparando...' : 'Próxima luta'}
          </button>
          <span className="text-sm text-slate-500">Seu time foi totalmente curado.</span>
          <button
            type="button"
            onClick={desistir}
            disabled={isLoading}
            className="text-sm font-medium text-slate-500 hover:text-red-600 hover:underline disabled:opacity-50"
          >
            Encerrar a run aqui
          </button>
        </div>
      )}

      {/* Fase: fim da run */}
      {estado.fase === 'fim' && (
        <div
          className={
            'rounded-xl border p-4 ' +
            (run.result === 'win' ? 'border-yellow-300 bg-yellow-50' : 'border-slate-300 bg-slate-100')
          }
        >
          <h2 className="text-xl font-extrabold text-slate-800">
            {run.result === 'win' ? 'Vitória! Run concluída.' : 'A run terminou.'}
          </h2>
          <p className="mb-3 text-sm text-slate-600">
            Total: {run.xp_earned} XP base e ₽ {run.money_earned}. Pokémon inimigos
            derrotados: {run.derrotados}.
          </p>
          {(estado.fimInfo ?? []).length > 0 && (
            <ul className="mb-3 list-inside list-disc text-sm font-medium text-slate-700">
              {estado.fimInfo.map((texto, i) => (
                <li key={`${i}-${texto}`}>{texto}</li>
              ))}
            </ul>
          )}
          {run.kind !== 'normal' ? (
            <button
              type="button"
              onClick={concluirGinasio}
              disabled={isLoading}
              className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {run.kind === 'elite4' ? 'Concluir e voltar à Elite 4' : 'Concluir e voltar aos ginásios'}
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/captura/${runId}`}
                className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500"
              >
                Ir para a captura
              </Link>
              <button
                type="button"
                onClick={encerrar}
                disabled={isLoading}
                className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-white disabled:opacity-50"
              >
                Encerrar sem capturar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}