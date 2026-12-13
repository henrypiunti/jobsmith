import { contextBridge, ipcRenderer } from 'electron'

export interface EstadoNavegador {
  url: string
  titulo: string
  podeVoltar: boolean
  podeAvancar: boolean
  carregando: boolean
}

export interface LimitesNavegador {
  x: number
  y: number
  width: number
  height: number
}

// Navegador integrado (ver src/main/navegador.ts)
const navegador = {
  estado: (): Promise<EstadoNavegador | undefined> => ipcRenderer.invoke('navegador:estado'),
  mostrar: (limites: LimitesNavegador): Promise<void> =>
    ipcRenderer.invoke('navegador:mostrar', limites),
  ocultar: (): Promise<void> => ipcRenderer.invoke('navegador:ocultar'),
  // Esconde a página real e devolve uma foto dela (data URL) para exibir no lugar
  congelar: (): Promise<string | null> => ipcRenderer.invoke('navegador:congelar'),
  definirLimites: (limites: LimitesNavegador): Promise<void> =>
    ipcRenderer.invoke('navegador:limites', limites),
  navegar: (url: string): Promise<void> => ipcRenderer.invoke('navegador:navegar', url),
  voltar: (): Promise<void> => ipcRenderer.invoke('navegador:voltar'),
  avancar: (): Promise<void> => ipcRenderer.invoke('navegador:avancar'),
  recarregar: (): Promise<void> => ipcRenderer.invoke('navegador:recarregar'),
  parar: (): Promise<void> => ipcRenderer.invoke('navegador:parar'),
  abrirExterno: (): Promise<void> => ipcRenderer.invoke('navegador:abrir-externo'),
  // Retorna a função para cancelar a inscrição
  aoMudarEstado: (callback: (estado: EstadoNavegador) => void): (() => void) => {
    const ouvinte = (_event: Electron.IpcRendererEvent, estado: EstadoNavegador): void =>
      callback(estado)
    ipcRenderer.on('navegador:estado', ouvinte)
    return () => ipcRenderer.removeListener('navegador:estado', ouvinte)
  }
}

const api = {
  navegador,
  ping: (): Promise<string> => ipcRenderer.invoke('ping'),
  setTheme: (theme: 'light' | 'dark' | 'system'): Promise<void> =>
    ipcRenderer.invoke('theme:set', theme),
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node
  }
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
