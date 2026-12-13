import { useState } from 'react'
import { Globe } from 'lucide-react'
import { AppSidebar, NAV_ITEMS, type Page } from '@/components/app-sidebar'
import { ThemeToggle } from '@/components/theme-toggle'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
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

  function abrirNavegador() {
    setOrigemNavegador(page)
    setPage('navegador')
  }

  const current = page === 'navegador' ? NAVEGADOR : NAV_ITEMS.find((item) => item.page === page)!
  const Icon = current.icon

  return (
    <SidebarProvider>
      <AppSidebar page={page} onNavigate={setPage} />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <h1 className="text-sm font-medium">{current.label}</h1>
          <ThemeToggle className="ml-auto" />
        </header>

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
      </SidebarInset>
    </SidebarProvider>
  )
}
