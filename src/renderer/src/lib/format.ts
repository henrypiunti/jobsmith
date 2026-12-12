import type { Modalidade, Salario, Vaga } from '@/services/vagas'

export const MODALIDADE_LABEL: Record<Modalidade, string> = {
  presencial: 'Presencial',
  hibrida: 'Híbrida',
  remota: 'Remota'
}

/** Ex.: "R$ 7.000 – R$ 9.500 / mês" ou "A combinar" */
export function formatarSalario(salario: Salario | null): string {
  if (!salario) return 'A combinar'
  const fmt = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: salario.moeda,
    maximumFractionDigits: 0
  })
  const valor =
    salario.max && salario.max !== salario.min
      ? `${fmt.format(salario.min)} – ${fmt.format(salario.max)}`
      : fmt.format(salario.min)
  return `${valor} / ${salario.periodo === 'mes' ? 'mês' : 'ano'}`
}

/** Ex.: "São Paulo, SP · Brasil" */
export function formatarLocal(vaga: Pick<Vaga, 'cidade' | 'estado' | 'pais'>): string {
  const cidadeEstado = vaga.cidade === vaga.estado ? vaga.cidade : `${vaga.cidade}, ${vaga.estado}`
  return `${cidadeEstado} · ${vaga.pais}`
}

/** Ex.: "hoje", "ontem", "há 5 dias", "há 2 semanas" */
export function formatarDataRelativa(iso: string): string {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'ontem'
  const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'always' })
  if (dias < 7) return rtf.format(-dias, 'day')
  if (dias < 30) return rtf.format(-Math.floor(dias / 7), 'week')
  return rtf.format(-Math.floor(dias / 30), 'month')
}

/** Ex.: "6 de dezembro de 2026" */
export function formatarData(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(iso))
}
