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
    titulo: 'Salve as vagas',
    texto:
      'Em Vagas, use o botão + para abrir o navegador integrado, encontre uma vaga em qualquer site e salve com o texto da própria página. Ela já entra em Selecionadas.',
    atalho: { label: 'Vagas', page: 'vagas' }
  },
  {
    titulo: 'Adapte com o Claude Code',
    texto:
      'Em Selecionadas, clique em Adaptar currículo numa vaga. O Claude Code do seu computador lê o currículo e a vaga e escreve uma versão adaptada, sem inventar experiência. Revise, edite, gere a carta de apresentação e exporte em PDF. A conta usada fica em Agentes.',
    atalho: { label: 'Selecionadas', page: 'selecionadas' }
  }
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
