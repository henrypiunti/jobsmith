import { Button } from '@/components/ui/button'
import { useTempoDecorrido } from '@/hooks/use-geracoes'
import { cn } from '@/lib/utils'
import { cancelarGeracao, descartarErroGeracao, type Geracao } from '@/services/adaptacoes'

interface EstadoGeracaoProps {
  geracao: Geracao
  /** Abre o diálogo para tentar de novo (no erro) */
  onTentarDeNovo: () => void
  className?: string
}

/** Andamento da geração do currículo adaptado ou da carta (com tempo e cancelar), ou o erro */
export function EstadoGeracao({ geracao, onTentarDeNovo, className }: EstadoGeracaoProps) {
  const tempo = useTempoDecorrido(geracao.status === 'gerando' ? geracao.iniciadaEm : null)

  if (geracao.status === 'erro') {
    return (
      <div
        role="alert"
        className={cn(
          'flex animate-aparecer flex-wrap items-center gap-x-4 gap-y-2 rounded-md border px-4 py-3',
          className
        )}
      >
        <p className="min-w-0 flex-1 text-sm text-destructive">{geracao.erro}</p>
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="sm" onClick={() => descartarErroGeracao(geracao.vagaId, geracao.tipo)}>
            Fechar
          </Button>
          <Button variant="outline" size="sm" onClick={onTentarDeNovo}>
            Tentar de novo
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div
      role="status"
      className={cn('relative animate-aparecer overflow-hidden rounded-md border', className)}
    >
      <div className="flex items-center gap-4 py-2 pr-2 pl-4">
        <p className="min-w-0 flex-1 text-sm">
          {geracao.tipo === 'carta'
            ? 'O Claude Code está escrevendo a carta.'
            : 'O Claude Code está adaptando o currículo.'}{' '}
          <span className="text-muted-foreground">Pode continuar usando o app.</span>
        </p>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">{tempo}</span>
        <Button variant="ghost" size="sm" onClick={() => cancelarGeracao(geracao.vagaId, geracao.tipo)}>
          Cancelar
        </Button>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden" aria-hidden="true">
        <div className="h-full w-2/5 animate-progresso bg-primary" />
      </div>
    </div>
  )
}
