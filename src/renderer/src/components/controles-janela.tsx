import { useEffect, useState } from 'react'
import { Copy, Minus, Square, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  alternarMaximizarJanela,
  aoMudarMaximizada,
  fecharJanela,
  janelaMaximizada,
  minimizarJanela,
  temControlesProprios
} from '@/services/janela'

const BOTAO =
  'flex h-full w-12 items-center justify-center text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset [&_svg]:size-4'

/**
 * Botões de minimizar, maximizar/restaurar e fechar, no canto direito do cabeçalho (Windows e
 * Linux). Fazem parte da página: seguem o tema e o fundo dos diálogos os cobre como o resto.
 */
export function ControlesJanela({ className }: { className?: string }) {
  const [maximizada, setMaximizada] = useState(false)

  useEffect(() => {
    if (!temControlesProprios) return
    janelaMaximizada().then(setMaximizada)
    return aoMudarMaximizada(setMaximizada)
  }, [])

  if (!temControlesProprios) return null

  return (
    <div className={cn('flex h-full shrink-0 items-stretch', className)}>
      <button
        type="button"
        aria-label="Minimizar"
        title="Minimizar"
        onClick={minimizarJanela}
        className={cn(BOTAO, 'hover:bg-accent')}
      >
        <Minus />
      </button>
      <button
        type="button"
        aria-label={maximizada ? 'Restaurar' : 'Maximizar'}
        title={maximizada ? 'Restaurar' : 'Maximizar'}
        onClick={alternarMaximizarJanela}
        className={cn(BOTAO, 'hover:bg-accent')}
      >
        {maximizada ? <Copy className="-scale-x-100 !size-3.5" /> : <Square className="!size-3.5" />}
      </button>
      <button
        type="button"
        aria-label="Fechar"
        title="Fechar"
        onClick={fecharJanela}
        className={cn(BOTAO, 'hover:bg-destructive hover:text-background')}
      >
        <X />
      </button>
    </div>
  )
}
