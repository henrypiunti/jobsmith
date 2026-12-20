import { useEffect, useState } from 'react'
import {
  aoMudarGeracoes,
  listarGeracoes,
  type Geracao,
  type TipoGeracao
} from '@/services/adaptacoes'

/** Chave de uma geração no mapa de useGeracoes: uma por vaga e tipo */
export const chaveGeracao = (vagaId: string, tipo: TipoGeracao): string => `${tipo}:${vagaId}`

/** Currículo ou carta da vaga em geração: até terminar, a vaga não pode ser editada nem excluída */
export function estaGerando(geracoes: Map<string, Geracao>, vagaId: string): boolean {
  return (['curriculo', 'carta'] as const).some(
    (tipo) => geracoes.get(chaveGeracao(vagaId, tipo))?.status === 'gerando'
  )
}

/**
 * Gerações (currículo adaptado e carta) em andamento ou que falharam, sempre atualizadas, pela
 * chave de chaveGeracao(vagaId, tipo). As que terminam bem saem da lista (ver aoConcluirAdaptacao).
 */
export function useGeracoes(): Map<string, Geracao> {
  const [geracoes, setGeracoes] = useState<Map<string, Geracao>>(new Map())

  useEffect(() => {
    let ativo = true
    const atualizar = (lista: Geracao[]) =>
      ativo &&
      setGeracoes(
        new Map(lista.map((geracao) => [chaveGeracao(geracao.vagaId, geracao.tipo), geracao]))
      )
    const cancelar = aoMudarGeracoes(atualizar)
    listarGeracoes().then(atualizar)
    return () => {
      ativo = false
      cancelar()
    }
  }, [])

  return geracoes
}

/** Tempo desde `inicio` (ISO 8601), atualizado a cada segundo. Ex.: "0:42", "2:05" */
export function useTempoDecorrido(inicio: string | null): string {
  const [agora, setAgora] = useState(() => Date.now())

  useEffect(() => {
    if (!inicio) return
    setAgora(Date.now())
    const timer = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [inicio])

  if (!inicio) return ''
  const segundos = Math.max(0, Math.floor((agora - new Date(inicio).getTime()) / 1000))
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}
