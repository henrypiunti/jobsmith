import { useEffect, useRef } from 'react'
import { Bookmark, FileText, Loader2, Mail } from 'lucide-react'
import { formatarDataCurta, formatarLocal } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Vaga } from '@/services/vagas'

interface VagaLinhaProps {
  vaga: Vaga
  ativa: boolean
  interessado?: boolean
  /** Já tem currículo adaptado */
  adaptada?: boolean
  /** Já tem carta de apresentação */
  comCarta?: boolean
  /** O currículo adaptado ou a carta está sendo gerado */
  gerando?: boolean
  onClick: () => void
}

/** Uma vaga na lista de triagem: compacta, para bater o olho em muitas de uma vez */
export function VagaLinha({
  vaga,
  ativa,
  interessado,
  adaptada,
  comCarta,
  gerando,
  onClick
}: VagaLinhaProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const local = formatarLocal(vaga)

  // A linha selecionada fica sempre visível (ex.: quando outra vaga ocupa o lugar da que saiu)
  useEffect(() => {
    if (ativa) ref.current?.scrollIntoView({ block: 'nearest' })
  }, [ativa])

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-current={ativa || undefined}
      className={cn(
        'relative flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-150',
        'hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none',
        ativa && 'bg-accent hover:bg-accent'
      )}
    >
      {/* Marca da linha selecionada */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-0 left-0 w-0.5 bg-primary transition-opacity duration-150',
          ativa ? 'opacity-100' : 'opacity-0'
        )}
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-sm font-medium">{vaga.titulo}</p>
        <p className="truncate text-xs text-muted-foreground">
          {vaga.empresa}
          {local && ` · ${local}`}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
        <time dateTime={vaga.publicadaEm} className="font-mono text-[11px] text-muted-foreground">
          {formatarDataCurta(vaga.publicadaEm)}
        </time>
        {interessado && (
          <Bookmark
            className="size-3.5 animate-destacar fill-primary text-primary"
            aria-label="Interesse registrado"
          />
        )}
        {gerando ? (
          <Loader2
            className="size-3.5 animate-spin text-muted-foreground"
            aria-label="Gerando com o Claude Code"
          />
        ) : (
          (adaptada || comCarta) && (
            <span className="flex gap-1 text-muted-foreground">
              {adaptada && <FileText className="size-3.5" aria-label="Currículo adaptado" />}
              {comCarta && <Mail className="size-3.5" aria-label="Carta de apresentação" />}
            </span>
          )
        )}
      </div>
    </button>
  )
}
