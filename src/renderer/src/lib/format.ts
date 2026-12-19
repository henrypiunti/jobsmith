import type { Modalidade, PeriodoCadastro, Vaga } from '@/services/vagas'

export const MODALIDADE_LABEL: Record<Modalidade, string> = {
  presencial: 'Presencial',
  hibrida: 'Híbrida',
  remota: 'Remota'
}

export const PERIODO_CADASTRO_LABEL: Record<PeriodoCadastro, string> = {
  todas: 'Qualquer data',
  hoje: 'Hoje',
  '7dias': 'Últimos 7 dias',
  '30dias': 'Últimos 30 dias'
}

/** Ex.: "São Paulo, SP · Brasil". Ignora as partes vazias; vazio se não houver nenhuma. */
export function formatarLocal(vaga: Pick<Vaga, 'cidade' | 'estado' | 'pais'>): string {
  const cidadeEstado =
    vaga.cidade === vaga.estado
      ? vaga.cidade
      : [vaga.cidade, vaga.estado].filter(Boolean).join(', ')
  return [cidadeEstado, vaga.pais].filter(Boolean).join(' · ')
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

/** Versão curta, para colunas de lista. Ex.: "hoje", "ontem", "5 dias", "2 sem", "3 meses" */
export function formatarDataCurta(iso: string): string {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'ontem'
  if (dias < 7) return `${dias} dias`
  if (dias < 30) return `${Math.floor(dias / 7)} sem`
  const meses = Math.floor(dias / 30)
  return meses === 1 ? '1 mês' : `${meses} meses`
}
