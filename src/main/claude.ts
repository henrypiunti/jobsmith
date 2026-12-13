// Integração com o Claude Code instalado na máquina da pessoa, usado em modo não interativo
// ("claude -p"). Este módulo só sabe encontrar o programa e executá-lo; o que pedir a ele
// fica nos módulos que o usam (ex.: skills.ts).
//
// O Claude Code usa o login que a pessoa já fez nele. Para o app não depender das
// configurações pessoais dela, cada execução ignora as configurações do usuário
// (--setting-sources project), servidores MCP (--strict-mcp-config) e comandos/skills,
// e não grava a sessão no histórico (--no-session-persistence).

import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { constants } from 'node:fs'
import { access } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

const NOMES = process.platform === 'win32' ? ['claude.exe'] : ['claude']
const TEMPO_LIMITE_PADRAO = 3 * 60 * 1000

/** Erro com mensagem pronta para mostrar na tela */
export class ErroClaude extends Error {}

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

  // Sem as variáveis de quando o app é aberto por dentro de uma sessão do Claude Code
  const env = { ...process.env }
  delete env['CLAUDECODE']
  delete env['CLAUDE_CODE_ENTRYPOINT']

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

    filho.on('error', (erro) => {
      clearTimeout(timer)
      processos.delete(filho)
      caminhoEmCache = undefined
      rejeitar(new ErroClaude(`Não foi possível executar o Claude Code (${erro.message}).`))
    })
    filho.on('close', (codigo) => {
      clearTimeout(timer)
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
