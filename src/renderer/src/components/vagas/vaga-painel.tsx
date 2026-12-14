import type { ReactNode } from 'react'
import { Bookmark, BookmarkCheck, EyeOff, ExternalLink, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { formatarData, formatarDataRelativa, formatarLocal, MODALIDADE_LABEL } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Vaga } from '@/services/vagas'

interface VagaPainelProps {
  vaga: Vaga | null
  interessado: boolean
  salvando: boolean
  onToggleInteresse: () => void
  /** Sem esta ação (ex.: em Selecionadas), o botão de pular não aparece */
  onPular?: () => void
  pulando?: boolean
  /** Conteúdo quando não há vaga para mostrar */
  vazio?: ReactNode
}

/** Abre a página da vaga no navegador do sistema */
export function abrirNoSite(vaga: Vaga) {
  window.open(vaga.site.url, '_blank')
}

/** Rótulo técnico: mono, pequeno, em caixa alta (estilo de ficha) */
function Rotulo({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'font-mono text-[11px] tracking-wider text-muted-foreground uppercase',
        className
      )}
    >
      {children}
    </span>
  )
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt>
        <Rotulo>{label}</Rotulo>
      </dt>
      <dd className="text-sm">{children || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  )
}

/** Detalhe da vaga selecionada, fixo ao lado da lista */
export function VagaPainel({
  vaga,
  interessado,
  salvando,
  onToggleInteresse,
  onPular,
  pulando = false,
  vazio
}: VagaPainelProps) {
  const atalhos: [string[], string][] = [
    [['J', 'K'], 'navegar'],
    [['I'], interessado ? 'remover interesse' : 'interesse'],
    ...(onPular && !interessado ? [[['P'], 'pular'] as [string[], string]] : []),
    [['O'], 'abrir no site']
  ]

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-card" aria-label="Detalhes da vaga">
      {!vaga ? (
        <div className="flex flex-1 items-center justify-center p-8">
          {vazio ?? (
            <p className="text-sm text-muted-foreground">Selecione uma vaga na lista.</p>
          )}
        </div>
      ) : (
        // key: troca de vaga com um fade rápido, sem deslocar o conteúdo
        <div key={vaga.id} className="min-h-0 flex-1 animate-aparecer overflow-y-auto">
          <article className="mx-auto max-w-2xl space-y-8 px-8 py-8">
            <header className="space-y-3">
              <p className="text-sm text-muted-foreground">{vaga.empresa}</p>
              <h2 className="text-2xl leading-tight font-semibold tracking-tight text-balance">
                {vaga.titulo}
              </h2>
              <p className="flex flex-wrap gap-x-2 font-mono text-xs text-muted-foreground">
                {[
                  vaga.modalidade && MODALIDADE_LABEL[vaga.modalidade],
                  formatarLocal(vaga),
                  formatarDataRelativa(vaga.publicadaEm)
                ]
                  .filter(Boolean)
                  .join('  ·  ')}
              </p>
            </header>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={interessado ? 'outline' : 'default'}
                aria-pressed={interessado}
                disabled={salvando || pulando}
                onClick={onToggleInteresse}
              >
                {salvando ? (
                  <Loader2 className="animate-spin" />
                ) : interessado ? (
                  <BookmarkCheck className="animate-destacar text-primary" />
                ) : (
                  <Bookmark />
                )}
                {interessado ? 'Interesse registrado' : 'Tenho interesse'}
                <Kbd
                  className={cn(
                    !interessado && 'border-primary-foreground/25 bg-transparent text-primary-foreground/80'
                  )}
                >
                  I
                </Kbd>
              </Button>
              {onPular && !interessado && (
                <Button variant="ghost" disabled={salvando || pulando} onClick={onPular}>
                  {pulando ? <Loader2 className="animate-spin" /> : <EyeOff />}
                  Pular
                  <Kbd>P</Kbd>
                </Button>
              )}
              <Button variant="ghost" className="ml-auto" onClick={() => abrirNoSite(vaga)}>
                <ExternalLink />
                Ver em {vaga.site.nome}
              </Button>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-y py-5 lg:grid-cols-4">
              <Info label="Cargo">{vaga.cargo}</Info>
              <Info label="Modalidade">
                {vaga.modalidade ? MODALIDADE_LABEL[vaga.modalidade] : ''}
              </Info>
              <Info label="Local">
                {[vaga.cidade, vaga.estado].filter(Boolean).join(', ') || vaga.pais}
              </Info>
              <Info label={vaga.origem === 'manual' ? 'Salva em' : 'Publicada em'}>
                {formatarData(vaga.publicadaEm)}
              </Info>
            </dl>

            <div className="space-y-3">
              <h3>
                <Rotulo>Descrição</Rotulo>
              </h3>
              {vaga.descricao ? (
                <p className="max-w-prose text-sm leading-7 whitespace-pre-line text-foreground/90">
                  {vaga.descricao}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Esta vaga não tem descrição.</p>
              )}
            </div>
          </article>
        </div>
      )}

      {/* Legenda dos atalhos de teclado */}
      <footer className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 border-t px-8 py-2.5 text-xs text-muted-foreground">
        {atalhos.map(([teclas, acao]) => (
          <span key={acao} className="inline-flex items-center gap-1.5">
            {teclas.map((tecla) => (
              <Kbd key={tecla}>{tecla}</Kbd>
            ))}
            {acao}
          </span>
        ))}
      </footer>
    </section>
  )
}
