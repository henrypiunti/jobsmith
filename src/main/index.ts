import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, Menu, nativeTheme, shell } from 'electron'
import icon from '../../resources/icon.png?asset'
import { registrarIpcAdaptacoes } from './adaptacoes'
import { registrarIpcCartas } from './cartas'
import { encerrarClaude, registrarIpcClaude } from './claude'
import { registrarIpcCurriculos } from './curriculos'
import { fecharBanco } from './banco'
import { encerrarGeracoes } from './geracoes'
import { criarNavegador, registrarIpcNavegador } from './navegador'
import { registrarIpcSkills } from './skills'
import { registrarIpcVagas } from './vagas'

// Barra de título própria (Windows e Linux): sem a barra do sistema. Os botões de minimizar,
// maximizar e fechar são desenhados pela tela, no cabeçalho do app (components/controles-janela.tsx),
// e pedem as ações por IPC. Assim fazem parte da página: seguem o tema e escurecem junto com o
// fundo dos diálogos. No macOS fica a barra do sistema.
const BARRA_PROPRIA = process.platform !== 'darwin'

/** Botões de minimizar, maximizar e fechar desenhados pela tela (ver BARRA_PROPRIA) */
function registrarControlesDaJanela(win: BrowserWindow): void {
  for (const canal of ['janela:minimizar', 'janela:alternar-maximizar', 'janela:fechar', 'janela:maximizada']) {
    ipcMain.removeHandler(canal)
  }
  ipcMain.handle('janela:minimizar', () => win.minimize())
  ipcMain.handle('janela:alternar-maximizar', () =>
    win.isMaximized() ? win.unmaximize() : win.maximize()
  )
  ipcMain.handle('janela:fechar', () => win.close())
  ipcMain.handle('janela:maximizada', () => win.isMaximized())
  // Avisa a tela para trocar o ícone de maximizar/restaurar
  const avisarMaximizada = (): void => {
    if (!win.isDestroyed()) win.webContents.send('janela:maximizada', win.isMaximized())
  }
  win.on('maximize', avisarMaximizada)
  win.on('unmaximize', avisarMaximizada)
}

/**
 * Sem menu, o atalho padrão do DevTools some. Rodando pelo código-fonte (`npm run dev` ou
 * `npm start`), F12 / Ctrl+Shift+I abrem o DevTools. No app empacotado, não.
 */
function permitirDevtoolsEmDesenvolvimento(win: BrowserWindow): void {
  if (app.isPackaged) return
  win.webContents.on('before-input-event', (event, input) => {
    const devtools =
      input.type === 'keyDown' &&
      (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i'))
    if (devtools) {
      win.webContents.toggleDevTools()
      event.preventDefault()
    }
  })
}

/** Links externos (target="_blank") abrem no navegador padrão, não em nova janela do app */
function abrirLinksNoNavegadorDoSistema(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url)
    return { action: 'deny' }
  })
}

/**
 * Com `npm run dev`, carrega o servidor do Vite (hot reload). Compilado (`npm start`, e no
 * futuro o app empacotado), carrega o HTML gerado em `out/`.
 */
function carregarTela(win: BrowserWindow): void {
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon,
    ...(BARRA_PROPRIA && { titleBarStyle: 'hidden' as const }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: false
    }
  })

  criarNavegador(win)
  registrarControlesDaJanela(win)
  permitirDevtoolsEmDesenvolvimento(win)
  abrirLinksNoNavegadorDoSistema(win)
  carregarTela(win)
}

// Remove o menu "File, Edit, View...". No macOS o menu fica na barra do sistema e é
// necessário para atalhos como Cmd+C/Cmd+V/Cmd+Q, então mantemos um menu mínimo lá.
function configurarMenu(): void {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
    )
  } else {
    Menu.setApplicationMenu(null)
  }
}

app.whenReady().then(() => {
  configurarMenu()
  registrarIpcNavegador()
  registrarIpcCurriculos()
  registrarIpcVagas()
  registrarIpcSkills()
  registrarIpcClaude()
  registrarIpcAdaptacoes()
  registrarIpcCartas()
  ipcMain.handle('theme:set', (_event, theme: unknown) => {
    if (theme === 'light' || theme === 'dark' || theme === 'system') {
      nativeTheme.themeSource = theme
    }
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('will-quit', () => {
  encerrarGeracoes()
  encerrarClaude()
  fecharBanco()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
