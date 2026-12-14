import { useEffect, useRef } from 'react'

/** Tecla (event.key, em minúsculas) → ação */
export type Atalhos = Record<string, () => void>

const REPETIVEIS = new Set(['j', 'k', 'arrowdown', 'arrowup'])

/** Foco num campo de texto, select ou área editável: as teclas são da pessoa, não do app */
function digitando(alvo: EventTarget | null): boolean {
  if (!(alvo instanceof HTMLElement)) return false
  return (
    alvo.isContentEditable ||
    alvo instanceof HTMLInputElement ||
    alvo instanceof HTMLTextAreaElement ||
    alvo instanceof HTMLSelectElement ||
    alvo.getAttribute('role') === 'combobox'
  )
}

/**
 * Atalhos de teclado de uma tela. Ficam desligados enquanto a pessoa digita, com Ctrl/Alt/Cmd
 * apertados ou com algum diálogo ou menu aberto por cima.
 */
export function useAtalhos(atalhos: Atalhos, ativo = true): void {
  // A versão mais recente das ações, sem registrar o listener de novo a cada render
  const atual = useRef(atalhos)
  useEffect(() => {
    atual.current = atalhos
  })

  useEffect(() => {
    if (!ativo) return
    function teclar(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const tecla = event.key.toLowerCase()
      // Segurar a tecla repete só a navegação, nunca uma ação
      if (event.repeat && !REPETIVEIS.has(tecla)) return
      if (digitando(event.target)) return
      if (document.querySelector('[role=dialog], [role=menu], [role=listbox]')) return
      const acao = atual.current[tecla]
      if (!acao) return
      event.preventDefault()
      acao()
    }
    window.addEventListener('keydown', teclar)
    return () => window.removeEventListener('keydown', teclar)
  }, [ativo])
}
