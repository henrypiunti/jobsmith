import { useEffect, useState } from 'react'
import { aoMudarGeracoes, listarGeracoes, type Geracao } from '@/services/adaptacoes'

/**
 * Gerações de currículo adaptado em andamento ou que falharam, por vaga, sempre atualizadas.
 * As que terminam bem saem da lista (ver aoConcluirAdaptacao).
 */
export function useGeracoes(): Map<string, Geracao> {
  const [geracoes, setGeracoes] = useState<Map<string, Geracao>>(new Map())

  useEffect(() => {
    let ativo = true
    const atualizar = (lista: Geracao[]) =>
      ativo && setGeracoes(new Map(lista.map((geracao) => [geracao.vagaId, geracao])))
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
