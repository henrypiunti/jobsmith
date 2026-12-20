import { useCallback, useEffect, useRef, useState } from 'react'

/** Tempo, em ms, para desfazer a última ação de uma lista (pular ou remover uma vaga) */
export const TEMPO_DESFAZER = 8000

interface Desfazer<T> {
  /** Item da última ação, enquanto ainda dá para desfazer */
  item: T | null
  /** Guarda o item e começa a contar o tempo para desfazer */
  mostrar: (item: T) => void
  /** Esquece o item antes do tempo (ex.: a ação foi desfeita) */
  limpar: () => void
}

/** Guarda o item da última ação por `duracao` ms, o tempo do aviso de desfazer */
export function useDesfazer<T>(duracao: number): Desfazer<T> {
  const [item, setItem] = useState<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const mostrar = useCallback(
    (novo: T) => {
      setItem(novo)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setItem(null), duracao)
    },
    [duracao]
  )

  const limpar = useCallback(() => {
    clearTimeout(timer.current)
    setItem(null)
  }, [])

  return { item, mostrar, limpar }
}
