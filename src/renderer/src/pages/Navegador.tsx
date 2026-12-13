import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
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

// Menus, dicas e selects do Radix são renderizados direto no <body>, fora do #root
const overlayAberto = () =>
  [...document.body.children].some((el) => el.id !== 'root' && el.tagName !== 'SCRIPT')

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

export default function Navegador({ onFechar, onVerSelecionadas }: NavegadorProps) {
  const navegador = window.api.navegador
  const [estado, setEstado] = useState<EstadoNavegador>(ESTADO_INICIAL)
  const [endereco, setEndereco] = useState('')
  const [sites, setSites] = useState<SiteSugerido[]>([])
  const [painelAberto, setPainelAberto] = useState(true)
  // Foto da página exibida enquanto um menu está aberto por cima dela
  const [foto, setFoto] = useState<string | null>(null)
  const areaRef = useRef<HTMLDivElement>(null)
  const { open, setOpen } = useSidebar()
  const sidebarAberta = useRef(open)
  // O setOpen do shadcn muda a cada abre/fecha; usá-lo como dependência de efeito
  // cria um ciclo infinito. Guardamos a versão mais recente numa ref.
  const setOpenRef = useRef(setOpen)
  useEffect(() => {
    setOpenRef.current = setOpen
  })

  const temPagina = estado.url !== '' && estado.url !== 'about:blank'

  // Recolhe a sidebar para dar espaço ao site; restaura ao sair (só na entrada e na saída)
  useEffect(() => {
    const estavaAberta = sidebarAberta.current
    setOpenRef.current(false)
    return () => setOpenRef.current(estavaAberta)
  }, [])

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

  // Posiciona a página real sobre a área reservada e acompanha mudanças de tamanho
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
      const deveCongelar = overlayAberto()
      if (deveCongelar === congelada) return
      congelada = deveCongelar
      const atual = ++pedido
      if (deveCongelar) {
        navegador.congelar().then((imagem) => {
          if (atual === pedido && imagem) setFoto(imagem)
        })
      } else {
        navegador.mostrar(limites()).then(() => {
          if (atual === pedido) setFoto(null)
        })
      }
    }
    const menus = new MutationObserver(sincronizar)
    menus.observe(document.body, { childList: true })

    return () => {
      observer.disconnect()
      menus.disconnect()
      window.removeEventListener('resize', atualizar)
      setFoto(null)
      navegador.ocultar()
    }
  }, [temPagina, navegador])

  function navegar(event: FormEvent) {
    event.preventDefault()
    const url = normalizarEndereco(endereco)
    if (url) navegador.navegar(url)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form onSubmit={navegar} className="flex shrink-0 items-center gap-1 border-b px-3 py-2">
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
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-6 p-8 text-center">
              <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
                <Globe className="size-5 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight">Navegador integrado</h2>
                <p className="text-sm text-muted-foreground">
                  Busque vagas em qualquer site. Digite um endereço acima ou comece por um destes:
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {sites.map((site) => (
                  <Button
                    key={site.url}
                    variant="outline"
                    size="sm"
                    onClick={() => navegador.navegar(site.url)}
                  >
                    {site.nome}
                  </Button>
                ))}
              </div>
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
