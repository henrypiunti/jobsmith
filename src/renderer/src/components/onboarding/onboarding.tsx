import { useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import type { Page } from '@/components/app-sidebar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Kbd } from '@/components/ui/kbd'

interface Etapa {
  titulo: string
  texto: string
  atalho: { label: string; page: Page }
}

/** O fluxo do app, na ordem em que a pessoa usa */
const ETAPAS: Etapa[] = [
  {
    titulo: 'Importe seu currículo',
    texto:
      'Em Perfil, importe o currículo (PDF, DOCX, Markdown ou texto). O original nunca é alterado.',
    atalho: { label: 'Perfil', page: 'perfil' }
  },
  {
    titulo: 'Faça a triagem das vagas',
    texto:
      'Em Vagas, passe pela lista com o teclado: marque interesse nas que valem a pena e pule o resto. Achou uma vaga em outro site? Salve pelo navegador integrado.',
    atalho: { label: 'Vagas', page: 'vagas' }
  },
  {
    titulo: 'Adapte com o Claude Code',
    texto:
      'O Claude Code do seu computador lê o currículo e cada vaga selecionada e escreve uma versão adaptada, sem inventar experiência. Escolha a conta em Agentes.',
    atalho: { label: 'Agentes', page: 'agentes' }
  }
]

const ATALHOS: [string[], string][] = [
  [['J', 'K'], 'próxima e anterior'],
  [['I'], 'tenho interesse'],
  [['P'], 'pular'],
  [['Z'], 'desfazer'],
  [['O'], 'abrir no site']
]

interface OnboardingProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: (page: Page) => void
}

/** Guia rápido: o fluxo do app numa tela só. Abre no primeiro uso e pelo botão de ajuda. */
export function Onboarding({ open, onOpenChange, onNavigate }: OnboardingProps) {
  const botaoPrincipal = useRef<HTMLButtonElement>(null)

  function irPara(page: Page) {
    onOpenChange(false)
    onNavigate(page)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-0 p-0 sm:max-w-xl"
        // Começa com o foco no botão principal: Enter fecha e leva ao Perfil
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          botaoPrincipal.current?.focus()
        }}
      >
        <DialogHeader className="gap-1.5 px-7 pt-7 pb-5 text-left">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Como o Jobsmith funciona
          </DialogTitle>
          <DialogDescription>
            Três passos, do currículo à candidatura. Dá para rever este guia no botão de ajuda.
          </DialogDescription>
        </DialogHeader>

        <ol className="border-y">
          {ETAPAS.map((etapa, i) => (
            <li key={etapa.titulo} className="flex gap-5 border-b px-7 py-4 last:border-b-0">
              <span className="pt-px font-mono text-xs text-primary tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm font-medium">{etapa.titulo}</p>
                  <button
                    type="button"
                    onClick={() => irPara(etapa.atalho.page)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-sm text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {etapa.atalho.label}
                    <ArrowRight className="size-3" />
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{etapa.texto}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="space-y-2.5 bg-muted/50 px-7 py-4">
          <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            Atalhos da triagem
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {ATALHOS.map(([teclas, acao]) => (
              <li key={acao} className="inline-flex items-center gap-1.5">
                {teclas.map((tecla) => (
                  <Kbd key={tecla} className="bg-card">
                    {tecla}
                  </Kbd>
                ))}
                {acao}
              </li>
            ))}
          </ul>
        </div>

        <DialogFooter className="border-t px-7 py-4">
          <Button ref={botaoPrincipal} onClick={() => irPara('perfil')}>
            Começar pelo perfil
            <ArrowRight />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
