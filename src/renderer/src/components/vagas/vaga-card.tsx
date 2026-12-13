import { Check, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatarDataRelativa, formatarLocal, MODALIDADE_LABEL } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Vaga } from '@/services/vagas'

interface VagaCardProps {
  vaga: Vaga
  ativa?: boolean
  interessado?: boolean
  onClick: () => void
}

export function VagaCard({ vaga, ativa, interessado, onClick }: VagaCardProps) {
  const local = formatarLocal(vaga)

  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className={cn(
        'group w-full rounded-xl border bg-card p-5 text-left transition-colors',
        'hover:border-primary/40 hover:bg-accent/40',
        'focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        ativa && 'border-primary/50 bg-accent/40'
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm text-muted-foreground">{vaga.empresa}</p>
          <h3 className="truncate font-medium tracking-tight group-hover:text-primary">
            {vaga.titulo}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {interessado && (
            <Badge variant="secondary" className="gap-1 text-primary">
              <Check className="size-3" />
              Interesse
            </Badge>
          )}
          <time dateTime={vaga.publicadaEm} className="text-xs text-muted-foreground">
            {formatarDataRelativa(vaga.publicadaEm)}
          </time>
        </div>
      </div>

      {(local || vaga.modalidade || vaga.cargo) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          {local && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" />
              {local}
            </span>
          )}
          {vaga.modalidade && <Badge variant="outline">{MODALIDADE_LABEL[vaga.modalidade]}</Badge>}
          {vaga.cargo && <Badge variant="outline">{vaga.cargo}</Badge>}
        </div>
      )}

      <p className="mt-4 text-right text-xs text-muted-foreground">via {vaga.site.nome}</p>
    </button>
  )
}
