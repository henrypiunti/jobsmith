import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, Menu, nativeTheme, shell } from 'electron'
import icon from '../../resources/icon.png?asset'
import { encerrarClaude, registrarIpcClaude } from './claude'
import { registrarIpcCurriculos } from './curriculos'
import { fecharBanco } from './banco'
import { criarNavegador, registrarIpcNavegador } from './navegador'
import { registrarIpcSkills } from './skills'
import { registrarIpcVagas } from './vagas'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: false
    }
  })

  criarNavegador(win)

  // Sem menu, o atalho padrão do DevTools some. Rodando pelo código-fonte (`npm run dev` ou
  // `npm start`), F12 / Ctrl+Shift+I abrem o DevTools. No app empacotado, não.
  if (!app.isPackaged) {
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

  // Links externos (target="_blank") abrem no navegador padrão, não em nova janela do app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url)
    return { action: 'deny' }
  })

  // Com `npm run dev`, carrega o servidor do Vite (hot reload). Compilado (`npm start`, e no
  // futuro o app empacotado), carrega o HTML gerado em `out/`.
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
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
  encerrarClaude()
  fecharBanco()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
