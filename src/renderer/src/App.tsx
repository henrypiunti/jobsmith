import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleHelp, FileText, Globe } from 'lucide-react'
import { AvisoAdaptacao } from '@/components/adaptacoes/aviso-adaptacao'
import { AppSidebar, NAV_ITEMS, type Page } from '@/components/app-sidebar'
import { ControlesJanela } from '@/components/controles-janela'
import { Onboarding } from '@/components/onboarding/onboarding'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { aoConcluirAdaptacao, aoMudarGeracoes } from '@/services/adaptacoes'
import { temControlesProprios } from '@/services/janela'
import { marcarOnboardingVisto, onboardingVisto } from '@/services/onboarding'
import type { Vaga } from '@/services/vagas'
import Adaptacao from '@/pages/Adaptacao'
import Agentes from '@/pages/Agentes'
import Navegador from '@/pages/Navegador'
import Perfil from '@/pages/Perfil'
import Selecionadas from '@/pages/Selecionadas'
import Vagas from '@/pages/Vagas'

// Telas fora da sidebar
const NAVEGADOR = { page: 'navegador' as const, label: 'Navegador integrado', icon: Globe }
const ADAPTACAO = { page: 'adaptacao' as const, label: 'Currículo adaptado', icon: FileText }

/** Aviso de adaptação que terminou enquanto a pessoa estava em outra tela */
type Aviso =
  | { tipo: 'pronto'; vaga: Vaga; adaptacaoId: number }
  | { tipo: 'erro'; vagaId: string; tituloVaga: string }

export default function App() {
  const [page, setPage] = useState<Page>('vagas')
  // Tela de onde o navegador integrado foi aberto, para voltar a ela ao fechar
  const [origemNavegador, setOrigemNavegador] = useState<Page>('vagas')
  const [guiaAberto, setGuiaAberto] = useState(false)
  // Revisão do currículo adaptado: a vaga e a versão a abrir (null = a mais recente)
  const [revisao, setRevisao] = useState<{ vaga: Vaga; versaoId: number | null } | null>(null)
  // Vaga que Selecionadas mostra ao abrir (ex.: ao voltar da revisão)
  const [vagaFoco, setVagaFoco] = useState<string | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)

  // Avisa quando uma adaptação termina ou falha, menos na revisão da própria vaga
  const telaAtual = useRef({ page, vagaRevisao: revisao?.vaga.id })
  telaAtual.current = { page, vagaRevisao: revisao?.vaga.id }
  useEffect(() => {
    const naRevisao = (vagaId: string) =>
      telaAtual.current.page === 'adaptacao' && telaAtual.current.vagaRevisao === vagaId
    const estados = new Map<string, string>()
    const cancelarGeracoes = aoMudarGeracoes((geracoes) => {
      for (const geracao of geracoes) {
        if (geracao.status === 'erro' && estados.get(geracao.vagaId) === 'gerando') {
          if (!naRevisao(geracao.vagaId)) {
            setAviso({ tipo: 'erro', vagaId: geracao.vagaId, tituloVaga: geracao.tituloVaga })
          }
        }
      }
      estados.clear()
      for (const geracao of geracoes) estados.set(geracao.vagaId, geracao.status)
    })
    const cancelarConcluidas = aoConcluirAdaptacao(({ adaptacao, vaga }) => {
      if (!naRevisao(vaga.id)) setAviso({ tipo: 'pronto', vaga, adaptacaoId: adaptacao.id })
    })
    return () => {
      cancelarGeracoes()
      cancelarConcluidas()
    }
  }, [])

  const fecharAviso = useCallback(() => setAviso(null), [])

  function abrirRevisao(vaga: Vaga, versaoId: number | null = null) {
    setRevisao({ vaga, versaoId })
    setPage('adaptacao')
  }

  function irParaSelecionadas(vagaId: string) {
    setVagaFoco(vagaId)
    setPage('selecionadas')
  }

  function abrirAviso() {
    if (!aviso) return
    if (aviso.tipo === 'pronto') abrirRevisao(aviso.vaga, aviso.adaptacaoId)
    else irParaSelecionadas(aviso.vagaId)
    setAviso(null)
  }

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

  const current =
    page === 'navegador'
      ? NAVEGADOR
      : page === 'adaptacao'
        ? ADAPTACAO
        : NAV_ITEMS.find((item) => item.page === page)!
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
          <h1 key={page} className="min-w-0 animate-aparecer truncate text-sm font-medium">
            {page === 'adaptacao' && revisao ? (
              // Na revisão, o cabeçalho diz de qual vaga é o currículo
              <>
                {revisao.vaga.titulo}
                <span className="font-normal text-muted-foreground"> · {revisao.vaga.empresa}</span>
              </>
            ) : (
              current.label
            )}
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
            <Selecionadas
              key={vagaFoco ?? ''}
              vagaInicialId={vagaFoco}
              onAbrirNavegador={abrirNavegador}
              onAbrirAdaptacao={(vaga) => abrirRevisao(vaga)}
              onIrParaPerfil={() => setPage('perfil')}
            />
          ) : page === 'adaptacao' && revisao ? (
            <Adaptacao
              key={revisao.vaga.id}
              vaga={revisao.vaga}
              versaoInicialId={revisao.versaoId}
              onVoltar={() => irParaSelecionadas(revisao.vaga.id)}
              onIrParaPerfil={() => setPage('perfil')}
            />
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
      {aviso && (
        <AvisoAdaptacao
          key={aviso.tipo === 'pronto' ? aviso.adaptacaoId : aviso.vagaId}
          tipo={aviso.tipo}
          tituloVaga={aviso.tipo === 'pronto' ? aviso.vaga.titulo : aviso.tituloVaga}
          onAbrir={abrirAviso}
          onFechar={fecharAviso}
        />
      )}
    </SidebarProvider>
  )
}
