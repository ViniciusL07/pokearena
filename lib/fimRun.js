import { revalidatePath } from 'next/cache'
import { getConfig } from '@/lib/config'

// Tamanho máximo de um time (regra de "time completo"; não é número de balanceamento).
const TAMANHO_TIME_CHEIO = 6

// Prepara o que acontece quando a run termina.
// Devolve { info, gravar }: info = mensagens para state.fimInfo;
// gravar() grava no banco e só deve ser chamada depois de salvar a run.
export async function prepararFim(supabase, userId, run, estado, venceu) {
  const info = []
  const gravacoes = []

  try {
    const cfg = await getConfig()

    if (run.kind === 'normal') {
      if (!venceu) {
        info.push('Sinergia: só aumenta ao derrotar o chefe da run.')
      } else if ((estado.tamanhoTime ?? 0) < TAMANHO_TIME_CHEIO) {
        info.push('Sinergia: só ganha pontos quem inicia a run com um time de 6 Pokémon.')
      } else if (run.team_id) {
        const [{ data: time }, { data: membros }] = await Promise.all([
          supabase
            .from('teams')
            .select('synergy_points')
            .eq('id', run.team_id)
            .eq('user_id', userId)
            .maybeSingle(),
          supabase.from('team_members').select('owned_pokemon_id').eq('team_id', run.team_id),
        ])

        const atuais = new Set((membros ?? []).map((m) => String(m.owned_pokemon_id)))
        const daRun = (estado.membros ?? []).map(String)
        const igual = atuais.size === daRun.length && daRun.every((id) => atuais.has(id))

        if (time && !igual) {
          info.push('O time foi alterado durante a run: sem ganho de sinergia.')
        } else if (time) {
          const arredondar = (n) => Math.round(n * 100) / 100
          const atual = Number(time.synergy_points)
          const novo = Math.min(cfg.synergy_max, arredondar(atual + cfg.synergy_per_run))
          if (novo > atual) {
            info.push(
              `Chefe derrotado com o time completo! Sinergia do time +${arredondar(novo - atual).toLocaleString('pt-BR')} (${novo.toLocaleString('pt-BR')}/${cfg.synergy_max}).`
            )
            // Só grava se a sinergia ainda for a que lemos.
            gravacoes.push(() =>
              supabase
                .from('teams')
                .update({ synergy_points: novo })
                .eq('id', run.team_id)
                .eq('user_id', userId)
                .eq('synergy_points', atual)
            )
          } else {
            info.push(`A sinergia do time já está no máximo (${cfg.synergy_max}).`)
          }
        }
      }
    }

    if (run.kind === 'gym' && venceu && run.gym_id) {
      const [{ data: gym }, { data: jaTem }] = await Promise.all([
        supabase.from('gyms').select('name, badge_name').eq('id', run.gym_id).maybeSingle(),
        supabase
          .from('user_badges')
          .select('gym_id')
          .eq('user_id', userId)
          .eq('gym_id', run.gym_id)
          .maybeSingle(),
      ])
      const nomeInsignia = gym?.badge_name || gym?.name || 'insígnia'
      if (jaTem) {
        info.push(`Você venceu o ginásio de novo (a insígnia ${nomeInsignia} já era sua).`)
      } else {
        info.push(`Insígnia conquistada: ${nomeInsignia}!`)
        gravacoes.push(() =>
          supabase
            .from('user_badges')
            .upsert(
              { user_id: userId, gym_id: run.gym_id },
              { onConflict: 'user_id,gym_id', ignoreDuplicates: true }
            )
        )
      }
    }

    if (run.kind === 'elite4' && venceu) {
      info.push('Você derrotou a Elite 4 e o Campeão!')
    }

  } catch (e) {
    console.error('Erro ao preparar o fim da run:', e.message)
  }

  return {
    info,
    async gravar() {
      for (const gravacao of gravacoes) {
        try {
          const { error } = await gravacao()
          if (error) console.error('Erro ao gravar o fim da run:', error.message)
        } catch (e) {
          console.error('Erro ao gravar o fim da run:', e.message)
        }
      }
      revalidatePath('/ginasios')
      revalidatePath('/elite-quatro')
      revalidatePath('/times')
    },
  }
}