import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface SecaoProps {
  titulo: string
  descricao?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * Seção de uma tela de configurações: título e explicação à esquerda, conteúdo à direita.
 * Seções seguidas são separadas por uma borda fina.
 */
export function Secao({ titulo, descricao, children, className }: SecaoProps) {
  return (
    <section
      className={cn(
        'grid gap-x-12 gap-y-4 border-b py-8 last:border-b-0 md:grid-cols-[14rem_minmax(0,1fr)]',
        className
      )}
    >
      <div className="space-y-1.5">
        <h2 className="text-sm font-semibold">{titulo}</h2>
        {descricao && <p className="text-sm leading-relaxed text-muted-foreground">{descricao}</p>}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  )
}
