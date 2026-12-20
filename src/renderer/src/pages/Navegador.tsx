import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
  RotateCw,
  X
} from 'lucide-react'
import { PainelNovaVaga } from '@/components/navegador/painel-nova-vaga'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSidebar } from '@/components/ui/sidebar'
import { listarSitesSugeridos, type SiteSugerido } from '@/services/navegador'

type EstadoNavegador = Parameters<Parameters<Window['api']['navegador']['aoMudarEstado']>[0]>[0]

interface NavegadorProps {
  onFechar: () => void
  onVerSelecionadas: () => void
}

// Menus, dicas, selects e diálogos do Radix são renderizados direto no <body>, fora do #root.
// Só importa o que fica por cima da área da página: um select no painel ao lado não cobre o
// site, e congelar a página por causa dele só faria a tela piscar.
// Dicas (tooltips) nunca congelam: aparecem e somem a cada passada do mouse (ex.: na sidebar
// recolhida) e cada troca pela foto e de volta piscaria a página. Ficam atrás do site.
const overlayCobre = (area: DOMRect) =>
  [...document.body.children].some((el) => {
    if (el.id === 'root' || el.tagName === 'SCRIPT') return false
    if (el.querySelector('[data-slot=tooltip-content]')) return false
    const r = el.getBoundingClientRect()
    return (
      r.width > 0 &&
      r.height > 0 &&
      r.left < area.right &&
      r.right > area.left &&
      r.top < area.bottom &&
      r.bottom > area.top
    )
  })

/** Espera o React aplicar a mudança e o navegador pintar o quadro seguinte */
const proximoQuadro = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  )

// Endereço digitado → URL: com esquema, usa direto; parece domínio, completa com https://;
// senão, pesquisa no Google
function normalizarEndereco(texto: string): string | null {
  const t = texto.trim()
  if (!t) return null
  if (/^https?:\/\//i.test(t)) return t
  if (/^[^\s/]+\.[^\s/]{2,}(\/\S*)?$/.test(t)) return `https://${t}`
  return `https://www.google.com/search?q=${encodeURIComponent(t)}`
}

const ESTADO_INICIAL: EstadoNavegador = {
  url: '',
  titulo: '',
  podeVoltar: false,
  podeAvancar: false,
  carregando: false
}

/** Recolhe a sidebar para dar espaço ao site; restaura ao sair (só na entrada e na saída) */
function useSidebarRecolhida(): void {
  const { open, setOpen } = useSidebar()
  const sidebarAberta = useRef(open)
  // O setOpen do shadcn muda a cada abre/fecha; usá-lo como dependência de efeito
  // cria um ciclo infinito. Guardamos a versão mais recente numa ref.
  const setOpenRef = useRef(setOpen)
  useEffect(() => {
    setOpenRef.current = setOpen
  })

  useEffect(() => {
    const estavaAberta = sidebarAberta.current
    setOpenRef.current(false)
    return () => setOpenRef.current(estavaAberta)
  }, [])
}

/**
 * Posiciona a página real (nativa) sobre a área reservada e acompanha mudanças de tamanho.
 * Devolve a foto da página exibida enquanto um menu está aberto por cima dela.
 */
function usePaginaNativa(
  areaRef: RefObject<HTMLDivElement | null>,
  temPagina: boolean
): string | null {
  const navegador = window.api.navegador
  const [foto, setFoto] = useState<string | null>(null)

  useEffect(() => {
    const area = areaRef.current
    if (!temPagina || !area) return

    const limites = () => {
      const r = area.getBoundingClientRect()
      return { x: r.left, y: r.top, width: r.width, height: r.height }
    }

    navegador.mostrar(limites())
    const atualizar = () => navegador.definirLimites(limites())
    const observer = new ResizeObserver(atualizar)
    observer.observe(area)
    window.addEventListener('resize', atualizar)

    // A página nativa fica por cima de tudo: com um menu aberto, troca pela foto
    let congelada = false
    let pedido = 0 // descarta respostas de pedidos anteriores
    const sincronizar = () => {
      const deveCongelar = overlayCobre(area.getBoundingClientRect())
      if (deveCongelar === congelada) return
      congelada = deveCongelar
      const atual = ++pedido
      if (deveCongelar) {
        // A foto entra primeiro e só depois a página real sai: nunca fica um quadro vazio
        navegador.congelar().then(async (imagem) => {
          if (atual !== pedido) return
          // Sem foto, a página real sai assim mesmo: senão ela fica por cima do menu
          if (!imagem) return navegador.ocultar()
          const img = new Image()
          img.src = imagem
          await img.decode().catch(() => {})
          if (atual !== pedido) return
          setFoto(imagem)
          await proximoQuadro()
          if (atual === pedido) navegador.ocultar()
        })
      } else {
        // A página real volta por cima da foto; a foto sai só depois que ela já apareceu
        navegador.mostrar(limites()).then(async () => {
          await proximoQuadro()
          if (atual === pedido) setFoto(null)
        })
      }
    }
    // Novos menus no <body> e mudanças de posição deles (o Radix posiciona depois de montar)
    const raiz = document.getElementById('root')
    const menus = new MutationObserver((mudancas) => {
      if (mudancas.some((m) => !raiz?.contains(m.target))) sincronizar()
    })
    menus.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'data-state']
    })

    return () => {
      observer.disconnect()
      menus.disconnect()
      window.removeEventListener('resize', atualizar)
      setFoto(null)
      navegador.ocultar()
    }
  }, [temPagina, navegador])

  return foto
}

export default function Navegador({ onFechar, onVerSelecionadas }: NavegadorProps) {
  const navegador = window.api.navegador
  const [estado, setEstado] = useState<EstadoNavegador>(ESTADO_INICIAL)
  const [endereco, setEndereco] = useState('')
  const [sites, setSites] = useState<SiteSugerido[]>([])
  const [painelAberto, setPainelAberto] = useState(true)
  const areaRef = useRef<HTMLDivElement>(null)
  useSidebarRecolhida()

  const temPagina = estado.url !== '' && estado.url !== 'about:blank'

  // Estado da página (retoma de onde parou se o navegador já foi usado)
  useEffect(() => {
    navegador.estado().then((atual) => atual && setEstado(atual))
    listarSitesSugeridos().then(setSites)
    return navegador.aoMudarEstado(setEstado)
  }, [navegador])

  // A barra de endereço acompanha a página atual
  useEffect(() => {
    if (temPagina) setEndereco(estado.url)
  }, [estado.url, temPagina])

  const foto = usePaginaNativa(areaRef, temPagina)

  function navegar(event: FormEvent) {
    event.preventDefault()
    const url = normalizarEndereco(endereco)
    if (url) navegador.navegar(url)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form
        onSubmit={navegar}
        className="relative flex shrink-0 items-center gap-1 border-b px-3 py-2"
      >
        {/* Barra de carregamento da página, sobre a borda inferior da barra de endereço */}
        {estado.carregando && (
          <div
            className="absolute inset-x-0 -bottom-px h-0.5 animate-aparecer overflow-hidden"
            role="progressbar"
            aria-label="Carregando página"
          >
            <div className="h-full w-2/5 animate-progresso rounded-full bg-primary" />
          </div>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Voltar"
          disabled={!estado.podeVoltar}
          onClick={() => navegador.voltar()}
        >
          <ArrowLeft />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Avançar"
          disabled={!estado.podeAvancar}
          onClick={() => navegador.avancar()}
        >
          <ArrowRight />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={estado.carregando ? 'Parar carregamento' : 'Recarregar'}
          disabled={!temPagina}
          onClick={() => (estado.carregando ? navegador.parar() : navegador.recarregar())}
        >
          {estado.carregando ? <X /> : <RotateCw />}
        </Button>

        <Input
          value={endereco}
          onChange={(event) => setEndereco(event.target.value)}
          onFocus={(event) => event.target.select()}
          placeholder="Digite um endereço ou pesquise"
          aria-label="Endereço"
          spellCheck={false}
          className="mx-2 h-8 flex-1"
        />

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Abrir no navegador do sistema"
          disabled={!temPagina}
          onClick={() => navegador.abrirExterno()}
        >
          <ExternalLink />
        </Button>
        <Button
          type="button"
          variant={painelAberto ? 'secondary' : 'ghost'}
          size="sm"
          aria-pressed={painelAberto}
          onClick={() => setPainelAberto((aberto) => !aberto)}
        >
          {painelAberto ? <PanelRightClose /> : <PanelRightOpen />}
          Nova vaga
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onFechar}>
          <X />
          Fechar
        </Button>
      </form>

      <div className="flex min-h-0 flex-1">
        {/* Área ocupada pela página real (WebContentsView nativa, posicionada por cima) */}
        <div ref={areaRef} className="relative min-h-0 min-w-0 flex-1">
          {foto && (
            <img src={foto} alt="" aria-hidden="true" className="absolute inset-0 size-full" />
          )}
          {!temPagina && (
            <div className="mx-auto flex h-full max-w-xl flex-col justify-center gap-6 p-8">
              <div className="space-y-2">
                <h2 className="text-xl font-semibold tracking-tight">
                  Encontre uma vaga em qualquer site
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Digite um endereço na barra acima ou comece por um destes. Abriu a vaga? Clique
                  num campo do painel ao lado e selecione o texto na página para preenchê-lo.
                </p>
              </div>
              <ul className="divide-y rounded-md border bg-card">
                {sites.map((site) => (
                  <li key={site.url}>
                    <button
                      type="button"
                      onClick={() => navegador.navegar(site.url)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-sm transition-colors duration-150 hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none"
                    >
                      <span className="font-medium">{site.nome}</span>
                      <span className="truncate font-mono text-[11px] text-muted-foreground">
                        {site.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {painelAberto && (
          <PainelNovaVaga url={temPagina ? estado.url : ''} onVerSelecionadas={onVerSelecionadas} />
        )}
      </div>
    </div>
  )
}
