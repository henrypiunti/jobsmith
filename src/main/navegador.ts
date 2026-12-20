// Navegador integrado: um WebContentsView (página real) posicionado dentro da janela
// principal, na área que a tela React reserva para ele. A tela informa os limites
// (bounds) e envia os comandos; aqui só repassamos o estado da página de volta.
// As páginas têm um preload próprio (src/preload/navegador-pagina.ts) que só avisa quando a
// pessoa seleciona um texto; o texto é repassado à tela para preencher o painel Nova vaga.

import { join } from 'node:path'
import {
  BrowserWindow,
  ipcMain,
  shell,
  WebContentsView,
  type NativeImage,
  type Rectangle
} from 'electron'
import type { EstadoNavegador } from '../preload'

// Sessão própria e persistente: logins nos sites de vagas ficam salvos, separados do app
const PARTICAO = 'persist:navegador'

const ehHttp = (url: string): boolean => /^https?:\/\//i.test(url)

const LIMITE_SELECAO = 20_000
// Espera antes de tentar a foto da página de novo, quando a primeira falha
const ESPERA_NOVA_FOTO = 100

class Navegador {
  private view: WebContentsView | null = null
  private visivel = false
  // Muda a cada mostrar/ocultar: um congelar que terminar depois disso é descartado
  private geracao = 0

  constructor(private readonly win: BrowserWindow) {
    win.on('closed', () => this.view?.webContents.close())
  }

  private obterView(): WebContentsView {
    if (this.view) return this.view

    // Conteúdo externo: isolado e sem Node. O preload roda em mundo isolado e não expõe
    // nada à página (sem acesso ao window.api)
    const view = new WebContentsView({
      webPreferences: {
        preload: join(__dirname, '../preload/navegador-pagina.js'),
        partition: PARTICAO,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    const wc = view.webContents

    // Links que pedem nova janela abrem na própria view
    wc.setWindowOpenHandler(({ url }) => {
      if (ehHttp(url)) wc.loadURL(url).catch(() => {})
      return { action: 'deny' }
    })
    // Só navegação web (bloqueia file://, javascript:, esquemas de apps externos etc.)
    wc.on('will-navigate', (event, url) => {
      if (!ehHttp(url)) event.preventDefault()
    })

    const enviar = (): void => this.enviarEstado()
    wc.on('did-start-loading', enviar)
    wc.on('did-stop-loading', enviar)
    wc.on('did-navigate', enviar)
    wc.on('did-navigate-in-page', enviar)
    wc.on('page-title-updated', enviar)

    this.view = view
    return view
  }

  /** Repassa à tela o texto selecionado, se veio da página principal deste navegador */
  receberSelecao(event: Electron.IpcMainEvent, texto: unknown): boolean {
    const wc = this.view?.webContents
    if (!wc || event.sender !== wc) return false
    if (event.senderFrame !== wc.mainFrame) return true
    if (typeof texto !== 'string' || !texto.trim() || this.win.isDestroyed()) return true
    this.win.webContents.send('navegador:selecao', texto.slice(0, LIMITE_SELECAO))
    return true
  }

  estado(): EstadoNavegador {
    const wc = this.view?.webContents
    if (!wc) return { url: '', titulo: '', podeVoltar: false, podeAvancar: false, carregando: false }
    return {
      url: wc.getURL(),
      titulo: wc.getTitle(),
      podeVoltar: wc.navigationHistory.canGoBack(),
      podeAvancar: wc.navigationHistory.canGoForward(),
      carregando: wc.isLoading()
    }
  }

  private enviarEstado(): void {
    if (this.win.isDestroyed()) return
    this.win.webContents.send('navegador:estado', this.estado())
  }

  mostrar(limites: Rectangle): void {
    this.geracao++
    const view = this.obterView()
    view.setBounds(limites)
    if (!this.visivel) {
      this.win.contentView.addChildView(view)
      this.visivel = true
    }
  }

  // Menus e dicas do React não aparecem por cima da página nativa. Enquanto um estiver
  // aberto, a tela mostra uma foto da página (mesma aparência) e a página real sai.
  // Aqui só se tira a foto: a tela tira a página real (ocultar) depois de pintar a foto,
  // para nunca aparecer um quadro vazio entre as duas.
  async congelar(): Promise<string | null> {
    if (!this.view || !this.visivel) return null
    const geracao = ++this.geracao
    const foto = await this.capturar(geracao)
    if (!foto || geracao !== this.geracao) return null // falhou, ou a tela pediu para mostrar
    return foto.toDataURL()
  }

  // O Electron às vezes não consegue tirar a foto (ex.: UnknownVizError logo depois de a
  // página carregar). Tenta de novo uma vez; sem foto, a tela oculta a página mesmo assim.
  private async capturar(geracao: number): Promise<NativeImage | null> {
    try {
      return await this.view!.webContents.capturePage()
    } catch {
      await new Promise((resolve) => setTimeout(resolve, ESPERA_NOVA_FOTO))
    }
    if (!this.view || geracao !== this.geracao) return null
    try {
      return await this.view.webContents.capturePage()
    } catch (erro) {
      console.warn('[navegador] não foi possível tirar a foto da página:', erro)
      return null
    }
  }

  ocultar(): void {
    this.geracao++
    if (this.view && this.visivel) this.win.contentView.removeChildView(this.view)
    this.visivel = false
  }

  definirLimites(limites: Rectangle): void {
    this.view?.setBounds(limites)
  }

  navegar(url: string): void {
    if (!ehHttp(url)) return
    // Rejeita com ERR_ABORTED em redirecionamentos; o estado chega pelos eventos
    this.obterView().webContents.loadURL(url).catch(() => {})
  }

  voltar(): void {
    this.view?.webContents.navigationHistory.goBack()
  }

  avancar(): void {
    this.view?.webContents.navigationHistory.goForward()
  }

  recarregar(): void {
    this.view?.webContents.reload()
  }

  parar(): void {
    this.view?.webContents.stop()
  }

  abrirExterno(): void {
    const url = this.view?.webContents.getURL()
    if (url && ehHttp(url)) shell.openExternal(url)
  }
}

const navegadores = new Map<number, Navegador>()

export function criarNavegador(win: BrowserWindow): void {
  const id = win.webContents.id
  navegadores.set(id, new Navegador(win))
  win.on('closed', () => navegadores.delete(id))
}

function lerLimites(valor: unknown): Rectangle | null {
  if (typeof valor !== 'object' || valor === null) return null
  const { x, y, width, height } = valor as Record<string, unknown>
  const numeros = [x, y, width, height]
  if (!numeros.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
  const [rx, ry, rw, rh] = (numeros as number[]).map((n) => Math.max(0, Math.round(n)))
  return { x: rx, y: ry, width: rw, height: rh }
}

// Registrado uma vez; cada chamada vai para o navegador da janela que a enviou
export function registrarIpcNavegador(): void {
  const de = (event: Electron.IpcMainInvokeEvent): Navegador | undefined =>
    navegadores.get(event.sender.id)

  ipcMain.handle('navegador:estado', (event) => de(event)?.estado())
  ipcMain.handle('navegador:mostrar', (event, limites: unknown) => {
    const r = lerLimites(limites)
    if (r) de(event)?.mostrar(r)
  })
  ipcMain.handle('navegador:ocultar', (event) => de(event)?.ocultar())
  ipcMain.handle('navegador:congelar', async (event) => (await de(event)?.congelar()) ?? null)
  ipcMain.handle('navegador:limites', (event, limites: unknown) => {
    const r = lerLimites(limites)
    if (r) de(event)?.definirLimites(r)
  })
  ipcMain.handle('navegador:navegar', (event, url: unknown) => {
    if (typeof url === 'string') de(event)?.navegar(url)
  })
  ipcMain.handle('navegador:voltar', (event) => de(event)?.voltar())
  ipcMain.handle('navegador:avancar', (event) => de(event)?.avancar())
  ipcMain.handle('navegador:recarregar', (event) => de(event)?.recarregar())
  ipcMain.handle('navegador:parar', (event) => de(event)?.parar())
  ipcMain.handle('navegador:abrir-externo', (event) => de(event)?.abrirExterno())

  // Vem do preload das páginas: procura o navegador dono da página que enviou
  ipcMain.on('navegador-pagina:selecao', (event, texto: unknown) => {
    for (const navegador of navegadores.values()) {
      if (navegador.receberSelecao(event, texto)) return
    }
  })
}
