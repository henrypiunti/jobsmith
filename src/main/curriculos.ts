// Currículos da pessoa, guardados na pasta Jobsmith/curriculos, dentro da pasta Documentos
// do sistema (o nome e o caminho variam conforme o sistema e o idioma, ex.: ~/Documents).
// A ordem (o primeiro é o currículo padrão) fica salva em ".ordem.json" na mesma pasta.
// Arquivos colocados direto na pasta também aparecem no app, no fim da lista.

import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, extname, join, parse } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import type { Curriculo } from '../preload'

const EXTENSOES = ['pdf', 'docx', 'md', 'txt']
const ARQUIVO_ORDEM = '.ordem.json'

export function pasta(): string {
  return join(app.getPath('documents'), 'Jobsmith', 'curriculos')
}

async function garantirPasta(): Promise<string> {
  const caminho = pasta()
  await mkdir(caminho, { recursive: true })
  return caminho
}

function ehCurriculo(nome: string): boolean {
  return !nome.startsWith('.') && EXTENSOES.includes(extname(nome).slice(1).toLowerCase())
}

// Aceita só um nome de arquivo simples, nunca um caminho (evita sair da pasta)
function validarNome(nome: unknown): string {
  if (typeof nome !== 'string' || !nome || basename(nome) !== nome || !ehCurriculo(nome)) {
    throw new Error('Nome de arquivo inválido.')
  }
  return nome
}

async function lerOrdem(dir: string): Promise<string[]> {
  try {
    const dados = JSON.parse(await readFile(join(dir, ARQUIVO_ORDEM), 'utf8'))
    return Array.isArray(dados) ? dados.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

async function salvarOrdem(dir: string, nomes: string[]): Promise<void> {
  await writeFile(join(dir, ARQUIVO_ORDEM), JSON.stringify(nomes, null, 2))
}

export async function listar(): Promise<Curriculo[]> {
  const dir = await garantirPasta()
  const entradas = await readdir(dir, { withFileTypes: true })
  const curriculos = await Promise.all(
    entradas
      .filter((entrada) => entrada.isFile() && ehCurriculo(entrada.name))
      .map(async (entrada) => {
        const info = await stat(join(dir, entrada.name))
        return { nome: entrada.name, tamanho: info.size, modificadoEm: info.mtimeMs }
      })
  )

  // Segue a ordem salva; arquivos novos vão para o fim, do mais antigo ao mais recente
  const ordem = await lerOrdem(dir)
  const posicao = (nome: string): number => {
    const indice = ordem.indexOf(nome)
    return indice === -1 ? Number.MAX_SAFE_INTEGER : indice
  }
  return curriculos.sort(
    (a, b) => posicao(a.nome) - posicao(b.nome) || a.modificadoEm - b.modificadoEm
  )
}

// Nome livre na pasta: "curriculo.pdf" vira "curriculo (1).pdf" se já existir
async function nomeLivre(dir: string, nome: string): Promise<string> {
  const existentes = new Set(await readdir(dir))
  const { name, ext } = parse(nome)
  let candidato = nome
  for (let i = 1; existentes.has(candidato); i++) candidato = `${name} (${i})${ext}`
  return candidato
}

async function importar(win: BrowserWindow | null): Promise<Curriculo[]> {
  const opcoes: Electron.OpenDialogOptions = {
    title: 'Importar currículos',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Currículos', extensions: EXTENSOES }]
  }
  const resultado = win ? await dialog.showOpenDialog(win, opcoes) : await dialog.showOpenDialog(opcoes)
  const dir = await garantirPasta()

  if (!resultado.canceled) {
    const ordem = (await listar()).map((curriculo) => curriculo.nome)
    for (const origem of resultado.filePaths) {
      if (!ehCurriculo(basename(origem))) continue
      const destino = await nomeLivre(dir, basename(origem))
      await copyFile(origem, join(dir, destino))
      ordem.push(destino)
    }
    await salvarOrdem(dir, ordem)
  }
  return listar()
}

async function reordenar(nomes: unknown): Promise<Curriculo[]> {
  if (!Array.isArray(nomes)) throw new Error('Ordem inválida.')
  const dir = await garantirPasta()
  await salvarOrdem(dir, nomes.map(validarNome))
  return listar()
}

// Move para a lixeira do sistema, para poder recuperar se foi engano
async function remover(nome: unknown): Promise<Curriculo[]> {
  const dir = await garantirPasta()
  await shell.trashItem(join(dir, validarNome(nome)))
  return listar()
}

async function abrirPasta(): Promise<void> {
  await shell.openPath(await garantirPasta())
}

export function registrarIpcCurriculos(): void {
  ipcMain.handle('curriculos:pasta', () => pasta())
  ipcMain.handle('curriculos:listar', () => listar())
  ipcMain.handle('curriculos:importar', (event) =>
    importar(BrowserWindow.fromWebContents(event.sender))
  )
  ipcMain.handle('curriculos:reordenar', (_event, nomes: unknown) => reordenar(nomes))
  ipcMain.handle('curriculos:remover', (_event, nome: unknown) => remover(nome))
  ipcMain.handle('curriculos:abrir-pasta', () => abrirPasta())
}
