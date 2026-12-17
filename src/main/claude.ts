// Integração com o Claude Code instalado na máquina da pessoa, usado em modo não interativo
// ("claude -p"). Este módulo só sabe encontrar o programa e executá-lo; o que pedir a ele
// fica nos módulos que o usam (ex.: skills.ts).
//
// O Claude Code usa o login que a pessoa já fez nele. Para o app não depender das
// configurações pessoais dela, cada execução ignora as configurações do usuário
// (--setting-sources project), servidores MCP (--strict-mcp-config) e comandos/skills,
// e não grava a sessão no histórico (--no-session-persistence).
//
// Cada conta do Claude Code é uma pasta de configuração: a padrão é ~/.claude e outras são
// escolhidas com a variável CLAUDE_CONFIG_DIR. A pessoa escolhe a conta na tela Agentes
// (salva em configuracoes.json); sem escolha, vale a do ambiente em que o app foi aberto.

import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { constants } from 'node:fs'
import { access, readdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, join, resolve, sep } from 'node:path'
import { BrowserWindow, dialog, ipcMain } from 'electron'
import type { ContaClaude, EstadoContasClaude, ResultadoConta } from '../shared/claude'
import { gravarConfiguracao, lerConfiguracoes } from './configuracoes'

const NOMES = process.platform === 'win32' ? ['claude.exe'] : ['claude']
const TEMPO_LIMITE_PADRAO = 3 * 60 * 1000

/** Erro com mensagem pronta para mostrar na tela */
export class ErroClaude extends Error {}

/** Execução cancelada pela pessoa (ver OpcoesExecucao.sinal) */
export class ErroCancelado extends ErroClaude {
  constructor() {
    super('Cancelado.')
  }
}

const PASTA_PADRAO = join(homedir(), '.claude')
// Conta do ambiente em que o app foi aberto (usada no modo automático)
const PASTA_AMBIENTE = resolve(process.env['CLAUDE_CONFIG_DIR'] || PASTA_PADRAO)

let caminhoEmCache: string | undefined
const processos = new Set<ChildProcess>()

async function executavel(caminho: string): Promise<boolean> {
  try {
    await access(caminho, constants.X_OK)
    return true
  } catch {
    return false
  }
}

// Quando o app é aberto pelo menu do sistema (e não por um terminal), o PATH não tem as
// pastas configuradas no shell da pessoa. Por isso, além do PATH, procura nos locais de
// instalação conhecidos e, por último, pergunta ao shell de login.
async function localizar(): Promise<string | undefined> {
  const pastas = [
    ...(process.env['PATH'] ?? '').split(delimiter).filter(Boolean),
    join(homedir(), '.local', 'bin'),
    join(homedir(), '.claude', 'local')
  ]
  for (const pasta of pastas) {
    for (const nome of NOMES) {
      const caminho = join(pasta, nome)
      if (await executavel(caminho)) return caminho
    }
  }

  const shell = process.env['SHELL']
  if (!shell || process.platform === 'win32') return undefined
  const caminho = await new Promise<string>((resolver) =>
    execFile(shell, ['-l', '-c', 'command -v claude'], { timeout: 5000 }, (erro, saida) =>
      resolver(erro ? '' : saida.trim().split('\n').pop() ?? '')
    )
  )
  return caminho && (await executavel(caminho)) ? caminho : undefined
}

async function caminhoClaude(): Promise<string> {
  // Se a pessoa instalar o Claude Code com o app aberto, a próxima tentativa já encontra
  if (!caminhoEmCache) caminhoEmCache = await localizar()
  if (!caminhoEmCache) {
    throw new ErroClaude(
      'Claude Code não encontrado. Instale-o e faça login nele antes de usar este recurso.'
    )
  }
  return caminhoEmCache
}

// ---------------------------------------------------------------------------------------
// Contas

/**
 * Variáveis de ambiente para usar a conta da pasta indicada. Para a pasta padrão a variável
 * é removida (apontá-la para ~/.claude faz o Claude Code procurar o arquivo de configuração
 * no lugar errado).
 */
function ambienteDaConta(pasta: string): NodeJS.ProcessEnv {
  const env = { ...process.env }
  // Sem as variáveis de quando o app é aberto por dentro de uma sessão do Claude Code
  delete env['CLAUDECODE']
  delete env['CLAUDE_CODE_ENTRYPOINT']
  if (resolve(pasta) === PASTA_PADRAO) delete env['CLAUDE_CONFIG_DIR']
  else env['CLAUDE_CONFIG_DIR'] = pasta
  return env
}

async function pastaEscolhida(): Promise<string | null> {
  const { claudeConfigDir } = await lerConfiguracoes()
  return claudeConfigDir ? resolve(claudeConfigDir) : null
}

async function pastaEmUso(): Promise<string> {
  return (await pastaEscolhida()) ?? PASTA_AMBIENTE
}

function exibicao(pasta: string): string {
  const casa = homedir()
  return pasta === casa ? '~' : pasta.startsWith(casa + sep) ? '~' + pasta.slice(casa.length) : pasta
}

async function ehPasta(caminho: string): Promise<boolean> {
  try {
    return (await stat(caminho)).isDirectory()
  } catch {
    return false
  }
}

/** Consulta o login da pasta com "claude auth status" (não usa a assinatura) */
async function statusConta(caminhoClaude: string, pasta: string): Promise<ContaClaude> {
  const conta: ContaClaude = {
    pasta,
    pastaExibicao: exibicao(pasta),
    logado: false,
    email: null,
    assinatura: null,
    metodo: null
  }
  // Sai com código 1 quando não há login, mas a resposta em JSON vem do mesmo jeito
  const saida = await new Promise<string>((resolver) =>
    execFile(
      caminhoClaude,
      ['auth', 'status', '--json'],
      { env: ambienteDaConta(pasta), timeout: 15000 },
      (_erro, stdout) => resolver(stdout ?? '')
    )
  )
  try {
    const dados = JSON.parse(saida)
    conta.logado = dados.loggedIn === true
    conta.email = typeof dados.email === 'string' ? dados.email : null
    conta.assinatura = typeof dados.subscriptionType === 'string' ? dados.subscriptionType : null
    conta.metodo =
      typeof dados.authMethod === 'string' && dados.authMethod !== 'none' ? dados.authMethod : null
  } catch {
    console.error('[claude] resposta inesperada do auth status em', pasta)
  }
  return conta
}

// Pastas candidatas: a padrão, as ~/.claude-* (ex.: ~/.claude-personal), a do ambiente e a
// escolhida. Só pastas que existem.
async function pastasCandidatas(escolhida: string | null): Promise<string[]> {
  const casa = homedir()
  let extras: string[] = []
  try {
    extras = (await readdir(casa, { withFileTypes: true }))
      .filter((entrada) => entrada.isDirectory() && entrada.name.startsWith('.claude-'))
      .map((entrada) => join(casa, entrada.name))
  } catch {
    // Sem acesso à pasta pessoal: segue só com as conhecidas
  }
  const todas = [PASTA_PADRAO, ...extras, PASTA_AMBIENTE, ...(escolhida ? [escolhida] : [])]
  const unicas = [...new Set(todas.map((pasta) => resolve(pasta)))]
  const existem = await Promise.all(unicas.map(ehPasta))
  return unicas.filter((_pasta, i) => existem[i])
}

async function estadoContas(): Promise<EstadoContasClaude> {
  const caminho = await caminhoClaude()
  const escolhida = await pastaEscolhida()
  const pastas = await pastasCandidatas(escolhida)
  const contas = await Promise.all(pastas.map((pasta) => statusConta(caminho, pasta)))
  return { contas, escolhida, ambiente: PASTA_AMBIENTE }
}

async function definirConta(pasta: unknown): Promise<ResultadoConta> {
  try {
    if (pasta === null) {
      await gravarConfiguracao('claudeConfigDir', undefined)
      return { estado: await estadoContas() }
    }
    if (typeof pasta !== 'string' || !pasta) return { erro: 'Pasta inválida.' }
    const absoluta = resolve(pasta)
    if (!(await ehPasta(absoluta))) return { erro: 'A pasta não existe.' }

    const conta = await statusConta(await caminhoClaude(), absoluta)
    if (!conta.logado) {
      return {
        erro: `Não há login do Claude Code em ${conta.pastaExibicao}. Faça login nela antes de escolher.`
      }
    }
    await gravarConfiguracao('claudeConfigDir', absoluta)
    return { estado: await estadoContas() }
  } catch (erro) {
    if (erro instanceof ErroClaude) return { erro: erro.message }
    console.error('[claude] falha ao definir a conta:', erro)
    return { erro: 'Não foi possível salvar a conta escolhida.' }
  }
}

async function escolherPasta(win: BrowserWindow | null): Promise<ResultadoConta | null> {
  const opcoes: Electron.OpenDialogOptions = {
    title: 'Pasta de configuração do Claude Code',
    defaultPath: homedir(),
    properties: ['openDirectory', 'showHiddenFiles']
  }
  const resultado = win ? await dialog.showOpenDialog(win, opcoes) : await dialog.showOpenDialog(opcoes)
  if (resultado.canceled || !resultado.filePaths[0]) return null
  return definirConta(resultado.filePaths[0])
}

// ---------------------------------------------------------------------------------------
// Execução

export interface OpcoesExecucao {
  /** Pedido enviado ao Claude Code (vai pela entrada padrão, não pela linha de comando) */
  prompt: string
  /** Pasta em que o Claude Code trabalha; as ferramentas de arquivo ficam limitadas a ela */
  pasta: string
  /** Ferramentas liberadas, ex.: ['Read']. Nenhuma outra fica disponível. */
  ferramentas: string[]
  /** JSON Schema da resposta: o Claude Code devolve um objeto validado nesse formato */
  esquema: object
  tempoLimite?: number
  /** Cancela a execução: o processo é encerrado e a promessa é rejeitada com ErroCancelado */
  sinal?: AbortSignal
}

interface SaidaJson {
  is_error?: boolean
  result?: string
  structured_output?: unknown
}

/** Executa "claude -p" e devolve a resposta estruturada (no formato de `esquema`) */
export async function executarClaude(opcoes: OpcoesExecucao): Promise<unknown> {
  const caminho = await caminhoClaude()
  const args = [
    '-p',
    '--output-format', 'json',
    '--json-schema', JSON.stringify(opcoes.esquema),
    '--tools', opcoes.ferramentas.join(','),
    '--allowedTools', opcoes.ferramentas.join(','),
    '--setting-sources', 'project',
    '--strict-mcp-config',
    '--disable-slash-commands',
    '--no-session-persistence'
  ]

  const env = ambienteDaConta(await pastaEmUso())
  if (opcoes.sinal?.aborted) throw new ErroCancelado()

  const saida = await new Promise<string>((resolver, rejeitar) => {
    // Sem shell: os argumentos vão direto ao programa, nada é interpretado como comando
    const filho = spawn(caminho, args, { cwd: opcoes.pasta, env, stdio: ['pipe', 'pipe', 'pipe'] })
    processos.add(filho)

    let stdout = ''
    let stderr = ''
    filho.stdout.setEncoding('utf8').on('data', (parte: string) => (stdout += parte))
    filho.stderr.setEncoding('utf8').on('data', (parte: string) => (stderr += parte))

    const timer = setTimeout(() => {
      filho.kill()
      rejeitar(new ErroClaude('O Claude Code demorou demais para responder. Tente de novo.'))
    }, opcoes.tempoLimite ?? TEMPO_LIMITE_PADRAO)

    const cancelar = (): void => {
      filho.kill()
      rejeitar(new ErroCancelado())
    }
    opcoes.sinal?.addEventListener('abort', cancelar, { once: true })

    filho.on('error', (erro) => {
      clearTimeout(timer)
      opcoes.sinal?.removeEventListener('abort', cancelar)
      processos.delete(filho)
      caminhoEmCache = undefined
      rejeitar(new ErroClaude(`Não foi possível executar o Claude Code (${erro.message}).`))
    })
    filho.on('close', (codigo) => {
      clearTimeout(timer)
      opcoes.sinal?.removeEventListener('abort', cancelar)
      processos.delete(filho)
      if (codigo === 0 || stdout.trim()) resolver(stdout)
      else {
        console.error('[claude] saiu com código', codigo, stderr)
        rejeitar(new ErroClaude('O Claude Code terminou com erro. Verifique se o login está feito.'))
      }
    })

    filho.stdin.end(opcoes.prompt)
  })

  let json: SaidaJson
  try {
    json = JSON.parse(saida)
  } catch {
    console.error('[claude] resposta inesperada:', saida)
    throw new ErroClaude('O Claude Code devolveu uma resposta inesperada.')
  }
  if (json.is_error || json.structured_output === undefined) {
    console.error('[claude] erro:', json.result)
    if (json.result && /not logged in|\/login/i.test(json.result)) {
      throw new ErroClaude(
        'Não há login do Claude Code na conta usada pelo app. Faça login nele ou escolha outra conta em Agentes.'
      )
    }
    throw new ErroClaude(
      json.result ? `O Claude Code respondeu com erro: ${json.result}` : 'O Claude Code não devolveu um resultado.'
    )
  }
  return json.structured_output
}

/** Encerra as execuções em andamento (ao fechar o app) */
export function encerrarClaude(): void {
  for (const filho of processos) filho.kill()
  processos.clear()
}

export function registrarIpcClaude(): void {
  ipcMain.handle('claude:contas', async () => {
    try {
      return { estado: await estadoContas() }
    } catch (erro) {
      if (erro instanceof ErroClaude) return { erro: erro.message }
      console.error('[claude] falha ao listar as contas:', erro)
      return { erro: 'Não foi possível verificar as contas do Claude Code.' }
    }
  })
  ipcMain.handle('claude:definir-conta', (_event, pasta: unknown) => definirConta(pasta))
  ipcMain.handle('claude:escolher-pasta', (event) =>
    escolherPasta(BrowserWindow.fromWebContents(event.sender))
  )
}
