import { useEffect } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Tempo até o aviso sumir sozinho */
const DURACAO = 10000

interface AvisoAdaptacaoProps {
  /** Pronto ou falhou */
  tipo: 'pronto' | 'erro'
  /** O que foi gerado: o currículo adaptado ou a carta */
  documento: 'curriculo' | 'carta'
  tituloVaga: string
  onAbrir: () => void
  onFechar: () => void
}

/**
 * Aviso flutuante, em qualquer tela, de que um currículo adaptado ou uma carta ficou pronto
 * (ou falhou).
 * A barra embaixo mostra quanto falta para ele sumir.
 */
export function AvisoAdaptacao({
  tipo,
  documento,
  tituloVaga,
  onAbrir,
  onFechar
}: AvisoAdaptacaoProps) {
  useEffect(() => {
    const timer = setTimeout(onFechar, DURACAO)
    return () => clearTimeout(timer)
  }, [onFechar])

  return (
    <div
      role={tipo === 'erro' ? 'alert' : 'status'}
      className="fixed right-4 bottom-4 z-40 flex w-[22rem] animate-surgir items-center gap-2 overflow-hidden rounded-md border bg-popover py-2 pr-1.5 pl-3 text-sm text-popover-foreground shadow-sm"
    >
      <div className="min-w-0 flex-1">
        <p className={tipo === 'erro' ? 'text-destructive' : undefined}>
          {documento === 'carta'
            ? tipo === 'erro'
              ? 'A carta de apresentação falhou'
              : 'Carta de apresentação pronta'
            : tipo === 'erro'
              ? 'A adaptação do currículo falhou'
              : 'Currículo adaptado pronto'}
        </p>
        <p className="truncate text-xs text-muted-foreground">{tituloVaga}</p>
      </div>
      <Button variant="outline" size="sm" className="shrink-0" onClick={onAbrir}>
        {tipo === 'erro' ? 'Ver' : 'Abrir'}
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Fechar aviso" onClick={onFechar}>
        <X />
      </Button>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-contagem bg-primary/40"
        style={{ animationDuration: `${DURACAO}ms` }}
      />
    </div>
  )
}
