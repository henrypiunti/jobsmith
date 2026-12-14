import { useEffect, useRef, useState } from 'react'

/**
 * Vaga selecionada numa lista que muda (pular, remover, trocar de página).
 * Se a vaga selecionada sai da lista, a seleção fica na mesma posição: a próxima vaga
 * ocupa o lugar dela, como numa caixa de entrada.
 */
export function useSelecao<T extends { id: string }>(lista: T[] | undefined) {
  const [id, setId] = useState<string | null>(null)
  // Posição da última seleção, usada quando a vaga selecionada não está mais na lista
  const ultimaPosicao = useRef(0)

  let indice = lista ? lista.findIndex((item) => item.id === id) : -1
  if (lista && lista.length > 0 && indice === -1) {
    indice = Math.min(ultimaPosicao.current, lista.length - 1)
  }
  const selecionada = lista && indice >= 0 ? lista[indice] : null

  useEffect(() => {
    if (indice >= 0) ultimaPosicao.current = indice
  })

  return {
    selecionada,
    indice,
    selecionar: (item: T) => setId(item.id),
    /** Seleciona a posição dada; devolve false se ela não existe na lista */
    irPara(posicao: number): boolean {
      if (!lista || posicao < 0 || posicao >= lista.length) return false
      setId(lista[posicao].id)
      return true
    },
    /** Para quando a lista vai ser trocada (outra página): seleciona esta posição na nova */
    selecionarPosicaoNaProxima(posicao: number) {
      ultimaPosicao.current = posicao
      setId(null)
    }
  }
}
