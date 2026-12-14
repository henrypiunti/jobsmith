import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'

interface AvisoDesfazerProps {
  children: ReactNode
  /** Tempo, em ms, até o aviso sumir; a barra embaixo mostra quanto falta */
  duracao: number
  onDesfazer: () => void
}

/** Aviso flutuante no pé da lista, com o botão (e o atalho Z) para desfazer a última ação */
export function AvisoDesfazer({ children, duracao, onDesfazer }: AvisoDesfazerProps) {
  return (
    <div
      role="status"
      className="absolute inset-x-3 bottom-3 z-10 flex animate-surgir items-center justify-between gap-3 overflow-hidden rounded-md border bg-popover py-1.5 pr-1.5 pl-3 text-sm text-popover-foreground shadow-sm"
    >
      <span className="min-w-0 truncate">{children}</span>
      <Button variant="ghost" size="sm" className="shrink-0" onClick={onDesfazer}>
        Desfazer
        <Kbd>Z</Kbd>
      </Button>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-contagem bg-primary/40"
        style={{ animationDuration: `${duracao}ms` }}
      />
    </div>
  )
}
