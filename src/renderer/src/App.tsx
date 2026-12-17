import { useEffect, useState } from 'react'
import { CircleHelp, Globe } from 'lucide-react'
import { AppSidebar, NAV_ITEMS, type Page } from '@/components/app-sidebar'
import { ControlesJanela } from '@/components/controles-janela'
import { Onboarding } from '@/components/onboarding/onboarding'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { temControlesProprios } from '@/services/janela'
import { marcarOnboardingVisto, onboardingVisto } from '@/services/onboarding'
import Agentes from '@/pages/Agentes'
import Navegador from '@/pages/Navegador'
import Perfil from '@/pages/Perfil'
import Selecionadas from '@/pages/Selecionadas'
import Vagas from '@/pages/Vagas'

// Telas fora da sidebar
const NAVEGADOR = { page: 'navegador' as const, label: 'Navegador integrado', icon: Globe }

export default function App() {
  const [page, setPage] = useState<Page>('vagas')
  // Tela de onde o navegador integrado foi aberto, para voltar a ela ao fechar
  const [origemNavegador, setOrigemNavegador] = useState<Page>('vagas')
  const [guiaAberto, setGuiaAberto] = useState(false)

  // Na primeira vez que o app abre, mostra o guia de boas-vindas
  useEffect(() => {
    onboardingVisto().then((visto) => !visto && setGuiaAberto(true))
  }, [])

  function alterarGuia(aberto: boolean) {
    setGuiaAberto(aberto)
    if (!aberto) marcarOnboardingVisto()
  }

  function abrirNavegador() {
    setOrigemNavegador(page)
    setPage('navegador')
  }

  const current = page === 'navegador' ? NAVEGADOR : NAV_ITEMS.find((item) => item.page === page)!
  const Icon = current.icon

  return (
    <SidebarProvider>
      <AppSidebar page={page} onNavigate={setPage} />
      {/* Altura fixa: cada tela rola por dentro (a de Vagas tem lista e detalhe lado a lado) */}
      <SidebarInset className="h-svh overflow-hidden">
        <header
          className={cn(
            'flex h-12 shrink-0 arrasta-janela items-center gap-2 border-b pl-4',
            !temControlesProprios && 'pr-4'
          )}
        >
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <h1 key={page} className="animate-aparecer text-sm font-medium">
            {current.label}
          </h1>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Abrir guia rápido"
              title="Guia rápido"
              onClick={() => setGuiaAberto(true)}
            >
              <CircleHelp className="size-4" />
            </Button>
            <ThemeToggle />
          </div>
          {/* Minimizar, maximizar e fechar (Windows e Linux) */}
          <ControlesJanela className="ml-1 self-stretch" />
        </header>

        {/* key: a tela nova aparece com um fade curto a cada troca (sem deslocamento) */}
        <div key={page} className="flex min-h-0 flex-1 animate-aparecer flex-col overflow-y-auto">
          {page === 'vagas' ? (
            <Vagas onAbrirNavegador={abrirNavegador} />
          ) : page === 'navegador' ? (
            <Navegador
              onFechar={() => setPage(origemNavegador)}
              onVerSelecionadas={() => setPage('selecionadas')}
            />
          ) : page === 'selecionadas' ? (
            <Selecionadas onAbrirNavegador={abrirNavegador} />
          ) : page === 'agentes' ? (
            <Agentes />
          ) : page === 'perfil' ? (
            <Perfil />
          ) : (
            /* Conteúdo provisório até cada tela ser criada */
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
                <Icon className="size-5 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight">{current.label}</h2>
                <p className="text-sm text-muted-foreground">Esta tela ainda será criada.</p>
              </div>
            </div>
          )}
        </div>
      </SidebarInset>

      <Onboarding open={guiaAberto} onOpenChange={alterarGuia} onNavigate={setPage} />
    </SidebarProvider>
  )
}
