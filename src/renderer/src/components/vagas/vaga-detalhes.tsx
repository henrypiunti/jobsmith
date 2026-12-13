import type { ReactNode } from 'react'
import { Check, EyeOff, ExternalLink, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import {
  formatarData,
  formatarDataRelativa,
  formatarLocal,
  MODALIDADE_LABEL
} from '@/lib/format'
import type { Vaga } from '@/services/vagas'

interface VagaDetalhesProps {
  vaga: Vaga | null
  open: boolean
  onOpenChange: (open: boolean) => void
  interessado: boolean
  salvando: boolean
  onToggleInteresse: () => void
  pulando: boolean
  onPular: () => void
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  )
}

function NaoInformado() {
  return <span className="font-normal text-muted-foreground">Não informado</span>
}

export function VagaDetalhes({
  vaga,
  open,
  onOpenChange,
  interessado,
  salvando,
  onToggleInteresse,
  pulando,
  onPular
}: VagaDetalhesProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-xl">
        {vaga && (
          <>
            <SheetHeader className="space-y-3 p-6 pr-12">
              <p className="text-sm text-muted-foreground">{vaga.empresa}</p>
              <SheetTitle className="text-xl leading-snug font-semibold tracking-tight">
                {vaga.titulo}
              </SheetTitle>
              <SheetDescription>{formatarLocal(vaga) || 'Local não informado'}</SheetDescription>
              {(vaga.modalidade || vaga.cargo) && (
                <div className="flex flex-wrap gap-2">
                  {vaga.modalidade && (
                    <Badge variant="outline">{MODALIDADE_LABEL[vaga.modalidade]}</Badge>
                  )}
                  {vaga.cargo && <Badge variant="outline">{vaga.cargo}</Badge>}
                </div>
              )}
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-6 pb-6">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-xl border bg-muted/30 p-5">
                <Info label="Cargo">{vaga.cargo || <NaoInformado />}</Info>
                <Info label="Modalidade">
                  {vaga.modalidade ? MODALIDADE_LABEL[vaga.modalidade] : <NaoInformado />}
                </Info>
                <Info label={vaga.origem === 'manual' ? 'Salva em' : 'Publicada em'}>
                  {formatarData(vaga.publicadaEm)}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {formatarDataRelativa(vaga.publicadaEm)}
                  </span>
                </Info>
                <Info label="Localização">
                  {vaga.cidade || vaga.estado ? (
                    [vaga.cidade, vaga.estado].filter(Boolean).join(', ')
                  ) : (
                    <NaoInformado />
                  )}
                  {vaga.pais && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {vaga.pais}
                    </span>
                  )}
                </Info>
                <Info label="Encontrada em">
                  <a
                    href={vaga.site.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                  >
                    {vaga.site.nome}
                    <ExternalLink className="size-3.5" />
                  </a>
                </Info>
              </dl>

              <Separator className="my-6" />

              <h3 className="mb-3 text-sm font-medium">Descrição</h3>
              {vaga.descricao ? (
                <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/85">
                  {vaga.descricao}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Sem descrição.</p>
              )}
            </div>

            <SheetFooter className="border-t p-6">
              <Button
                size="lg"
                variant={interessado ? 'outline' : 'default'}
                aria-pressed={interessado}
                disabled={salvando || pulando}
                onClick={onToggleInteresse}
                className="w-full"
              >
                {salvando ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  interessado && <Check className="size-4 text-primary" />
                )}
                {interessado ? 'Interesse registrado' : 'Tenho interesse'}
              </Button>
              {interessado ? (
                <p className="text-center text-xs text-muted-foreground">
                  Clique novamente para remover seu interesse.
                </p>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={salvando || pulando}
                  onClick={onPular}
                  className="mx-auto text-muted-foreground"
                >
                  {pulando ? <Loader2 className="size-4 animate-spin" /> : <EyeOff className="size-4" />}
                  Pular vaga
                </Button>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
