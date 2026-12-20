// Currículos adaptados por vaga. O Claude Code lê o currículo base (na pasta de currículos) e a
// vaga, e escreve uma versão adaptada, sem inventar nada. Cada geração é uma nova versão:
// o texto fica em Documentos/Jobsmith/adaptados/<empresa-titulo>/vN.md (a pessoa pode editar)
// e os dados da geração na tabela resume_adaptations (ver banco.ts).
//
// O andamento da geração fica em geracoes.ts, o prompt em prompt-adaptacao.ts e a exportação
// em PDF em exportar-pdf.ts.

import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join, sep } from 'node:path'
import { app, BrowserWindow, clipboard, ipcMain, shell } from 'electron'
import type {
  Adaptacao,
  Cobertura,
  Mudanca,
  PedidoGeracao,
  ResultadoAbrir,
  ResultadoExportar,
  ResultadoGerar
} from '../shared/adaptacoes'
import type { Skill } from '../shared/skills'
import type { Vaga } from '../shared/vagas'
import { abrirPastaDoArquivo, gravarAtomico, proximoArquivoVersao } from './arquivos'
import { banco } from './banco'
import { ErroCancelado, ErroClaude, executarClaude } from './claude'
import { listar as listarCurriculos, pasta as pastaCurriculos } from './curriculos'
import { conferirPdf } from './ats'
import { normalizarDatas } from './datas'
import { escolherDestinoPdf, exportados, nomePdf } from './exportar-pdf'
import {
  cancelar,
  descartarErro,
  iniciarGeracao,
  lerInstrucao,
  listarGeracoes,
  TEMPO_LIMITE
} from './geracoes'
import { markdownParaTexto } from './markdown'
import { calcularCobertura, lerPalavras, listarPalavras, salvarPalavras } from './palavras-chave'
import { gerarPdf, htmlDoDocumento, type TipoDocumento } from './pdf'
import { esquema, promptAdaptacao } from './prompt-adaptacao'
import { listarManuais } from './skills'
import { buscarVaga } from './vagas'

export interface LinhaAdaptacao {
  id: number
  job_id: string
  version: number
  base_resume: string
  base_text: string
  instruction: string | null
  language: string
  file_path: string
  changes: string
  cuts: string
  gaps: string
  created_at: string
}

// Formatos que o Claude Code consegue ler (DOCX ele não lê). MD e TXT o app lê direto.
const FORMATOS_LIDOS = ['pdf', 'md', 'txt']
const FORMATOS_TEXTO = ['md', 'txt']

export function pastaAdaptados(): string {
  return join(app.getPath('documents'), 'Jobsmith', 'adaptados')
}

// ---------------------------------------------------------------------------------------
// Banco

function listaJson<T>(texto: string, valido: (item: unknown) => item is T): T[] {
  try {
    const dados = JSON.parse(texto)
    return Array.isArray(dados) ? dados.filter(valido) : []
  } catch {
    return []
  }
}

const ehTexto = (item: unknown): item is string => typeof item === 'string' && !!item.trim()
const ehMudanca = (item: unknown): item is Mudanca =>
  typeof item === 'object' &&
  item !== null &&
  ehTexto((item as Mudanca).mudanca) &&
  typeof (item as Mudanca).motivo === 'string'

function paraAdaptacao(linha: LinhaAdaptacao): Adaptacao {
  return {
    id: linha.id,
    vagaId: linha.job_id,
    versao: linha.version,
    curriculoBase: linha.base_resume,
    instrucao: linha.instruction,
    idioma: linha.language,
    arquivo: linha.file_path,
    mudancas: listaJson(linha.changes, ehMudanca),
    cortes: listaJson(linha.cuts, ehTexto),
    lacunas: listaJson(linha.gaps, ehTexto),
    criadaEm: linha.created_at
  }
}

export function linhaPorId(id: unknown): LinhaAdaptacao {
  if (typeof id !== 'number' || !Number.isInteger(id)) throw new Error('Id inválido.')
  const linha = banco().prepare('SELECT * FROM resume_adaptations WHERE id = ?').get(id) as
    | LinhaAdaptacao
    | undefined
  if (!linha) throw new Error('Versão não encontrada.')
  return linha
}

/** Versões do currículo adaptado para a vaga, da mais recente para a mais antiga */
function listarPorVaga(vagaId: unknown): Adaptacao[] {
  if (typeof vagaId !== 'string') return []
  const linhas = banco()
    .prepare('SELECT * FROM resume_adaptations WHERE job_id = ? ORDER BY version DESC')
    .all(vagaId) as unknown as LinhaAdaptacao[]
  return linhas.map(paraAdaptacao)
}

/** Quantas versões cada vaga tem (só as vagas com alguma) */
function contarPorVaga(): Record<string, number> {
  const linhas = banco()
    .prepare('SELECT job_id, COUNT(*) AS total FROM resume_adaptations GROUP BY job_id')
    .all() as { job_id: string; total: number }[]
  return Object.fromEntries(linhas.map((linha) => [linha.job_id, linha.total]))
}

async function abrir(id: unknown): Promise<ResultadoAbrir> {
  try {
    const linha = linhaPorId(id)
    let texto: string
    try {
      texto = await readFile(linha.file_path, 'utf8')
    } catch {
      return {
        erro: `O arquivo desta versão não foi encontrado (${basename(linha.file_path)}). Ele pode ter sido movido ou apagado.`
      }
    }
    return { adaptacao: { ...paraAdaptacao(linha), texto, original: linha.base_text } }
  } catch (erro) {
    console.error('[adaptacoes] falha ao abrir:', erro)
    return { erro: 'Não foi possível abrir esta versão.' }
  }
}

/** Grava o texto editado no arquivo da versão (troca atômica, nunca fica pela metade) */
async function salvar(id: unknown, texto: unknown): Promise<void> {
  if (typeof texto !== 'string') throw new Error('Texto inválido.')
  await gravarAtomico(linhaPorId(id).file_path, texto)
}

// ---------------------------------------------------------------------------------------
// Pastas e arquivos

/** "Acme S.A." + "Dev Front-end Sênior" → "acme-s-a-dev-front-end-senior" */
function slug(texto: string): string {
  return (
    texto
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/, '') || 'vaga'
  )
}

/**
 * Pasta das versões da vaga: a mesma das versões anteriores; na primeira, uma nova com o nome
 * da empresa e do título (com sufixo se o nome já for de outra vaga).
 */
export function pastaDaVaga(vaga: Vaga): string {
  const anterior = banco()
    .prepare('SELECT file_path FROM resume_adaptations WHERE job_id = ? ORDER BY version DESC')
    .get(vaga.id) as { file_path: string } | undefined
  if (anterior) return dirname(anterior.file_path)

  const base = join(pastaAdaptados(), slug(`${vaga.empresa} ${vaga.titulo}`))
  const emUso = (pasta: string): boolean =>
    existsSync(pasta) ||
    banco()
      .prepare("SELECT 1 FROM resume_adaptations WHERE file_path LIKE ? ESCAPE '\\'")
      .get(pasta.replace(/[\\%_]/g, '\\$&') + sep + '%') !== undefined
  let pasta = base
  for (let i = 2; emUso(pasta); i++) pasta = `${base}-${i}`
  return pasta
}

// ---------------------------------------------------------------------------------------
// Geração

interface RespostaClaude {
  idioma?: unknown
  curriculo?: unknown
  mudancas?: unknown
  cortes?: unknown
  lacunas?: unknown
  original?: unknown
  palavrasChave?: unknown
}

/** Lê o currículo base; devolve o nome validado e o texto (só de MD e TXT) */
async function lerBase(nome: unknown): Promise<{ nome: string; texto: string | null }> {
  const curriculos = await listarCurriculos()
  const base = curriculos.find((curriculo) => curriculo.nome === nome)
  if (!base) throw new ErroClaude('O currículo escolhido não está mais na pasta de currículos.')
  const formato = extname(base.nome).slice(1).toLowerCase()
  if (!FORMATOS_LIDOS.includes(formato)) {
    throw new ErroClaude(
      'O Claude Code não lê arquivos DOCX. Escolha um currículo em PDF, Markdown ou texto.'
    )
  }
  const texto = FORMATOS_TEXTO.includes(formato)
    ? await readFile(join(pastaCurriculos(), base.nome), 'utf8')
    : null
  return { nome: base.nome, texto }
}

/** O que a versão guarda da resposta do Claude Code */
interface RespostaLida {
  curriculo: string
  original: string
  idioma: string
  mudancas: Mudanca[]
  cortes: string[]
  lacunas: string[]
}

/** Confere a resposta do Claude Code; sem o currículo adaptado, a geração falha */
function lerResposta(resposta: RespostaClaude, textoBase: string | null): RespostaLida {
  const curriculo =
    typeof resposta.curriculo === 'string' ? normalizarDatas(resposta.curriculo.trim()) : ''
  if (!curriculo) throw new ErroClaude('O Claude Code não devolveu o currículo adaptado.')
  const original =
    textoBase ?? (typeof resposta.original === 'string' ? resposta.original.trim() : '')
  const idioma =
    typeof resposta.idioma === 'string' && resposta.idioma.trim() ? resposta.idioma.trim() : 'pt-BR'
  const lista = <T>(valor: unknown, valido: (item: unknown) => item is T): T[] =>
    Array.isArray(valor) ? valor.filter(valido) : []
  return {
    curriculo,
    original,
    idioma,
    mudancas: lista(resposta.mudancas, ehMudanca),
    cortes: lista(resposta.cortes, ehTexto),
    lacunas: lista(resposta.lacunas, ehTexto)
  }
}

/** Grava o currículo adaptado como a próxima versão, na pasta da vaga */
async function gravarVersao(
  vaga: Vaga,
  curriculo: string
): Promise<{ versao: number; arquivo: string }> {
  const pasta = pastaDaVaga(vaga)
  await mkdir(pasta, { recursive: true })
  const { ultima } = banco()
    .prepare('SELECT COALESCE(MAX(version), 0) AS ultima FROM resume_adaptations WHERE job_id = ?')
    .get(vaga.id) as { ultima: number }
  const { versao, arquivo } = proximoArquivoVersao(pasta, 'v', ultima)
  await writeFile(arquivo, curriculo + '\n')
  return { versao, arquivo }
}

/** Registra no banco a versão gravada */
function inserirAdaptacao(
  vagaId: string,
  gravada: { versao: number; arquivo: string },
  curriculoBase: string,
  instrucao: string | undefined,
  resposta: RespostaLida
): Adaptacao {
  const { lastInsertRowid } = banco()
    .prepare(
      `INSERT INTO resume_adaptations (
        job_id, version, base_resume, base_text, instruction, language, file_path,
        changes, cuts, gaps, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      vagaId,
      gravada.versao,
      curriculoBase,
      resposta.original,
      instrucao ?? null,
      resposta.idioma,
      gravada.arquivo,
      JSON.stringify(resposta.mudancas),
      JSON.stringify(resposta.cortes),
      JSON.stringify(resposta.lacunas),
      new Date().toISOString()
    )
  return paraAdaptacao(linhaPorId(Number(lastInsertRowid)))
}

async function executarGeracao(
  vaga: Vaga,
  curriculoBase: string,
  instrucao: string | undefined,
  skills: Skill[],
  sinal: AbortSignal
): Promise<Adaptacao> {
  const base = await lerBase(curriculoBase)
  const comOriginal = base.texto === null
  const palavras = listarPalavras(vaga.id)

  const resposta = (await executarClaude({
    prompt: promptAdaptacao(base.nome, vaga, instrucao, comOriginal, palavras, skills),
    pasta: pastaCurriculos(),
    ferramentas: ['Read'],
    esquema: esquema(comOriginal, palavras.length === 0),
    tempoLimite: TEMPO_LIMITE,
    sinal
  })) as RespostaClaude
  const lida = lerResposta(resposta, base.texto)

  // Cancelada enquanto o Claude Code terminava: não grava nada
  if (sinal.aborted) throw new ErroCancelado()

  // Primeira geração da vaga: guarda as palavras-chave para as próximas e para a carta
  if (palavras.length === 0) salvarPalavras(vaga.id, lerPalavras(resposta.palavrasChave))

  const gravada = await gravarVersao(vaga, lida.curriculo)
  return inserirAdaptacao(vaga.id, gravada, base.nome, instrucao, lida)
}

function gerar(pedido: unknown): ResultadoGerar {
  const p = (typeof pedido === 'object' && pedido !== null ? pedido : {}) as Partial<PedidoGeracao>
  if (typeof p.vagaId !== 'string') return { erro: 'Vaga inválida.' }
  const curriculoBase = p.curriculoBase
  if (typeof curriculoBase !== 'string' || !curriculoBase) {
    return { erro: 'Escolha o currículo base.' }
  }
  const instrucao = lerInstrucao(p.instrucao)

  // Skills adicionadas à mão no perfil, a menos que a pessoa tenha desligado a opção
  const skills = p.usarSkills === false ? [] : listarManuais()

  const vaga = buscarVaga(p.vagaId)
  if (!vaga) return { erro: 'Vaga não encontrada.' }
  return iniciarGeracao(vaga, 'curriculo', async (sinal) => ({
    tipo: 'curriculo',
    vaga,
    adaptacao: await executarGeracao(vaga, curriculoBase, instrucao, skills, sinal)
  }))
}

// ---------------------------------------------------------------------------------------
// Palavras-chave

/**
 * Cobertura das palavras-chave da vaga em `texto` (null se a vaga ainda não tem). No
 * currículo, as skills adicionadas à mão no perfil também contam como fonte: uma palavra-chave
 * que a pessoa declarou ter não é lacuna. Na carta, a fonte é só o currículo adaptado.
 */
function cobertura(
  vagaId: unknown,
  texto: unknown,
  fonte: unknown,
  tipo: unknown
): Cobertura | null {
  if (typeof vagaId !== 'string') return null
  const palavras = listarPalavras(vagaId)
  if (palavras.length === 0) return null
  let textoFonte = typeof fonte === 'string' ? fonte : ''
  if (tipo === 'curriculo') {
    const skills = listarManuais().map((skill) => skill.nome)
    if (skills.length > 0) textoFonte += `\n\n${skills.join('\n')}`
  }
  return calcularCobertura(palavras, typeof texto === 'string' ? texto : '', textoFonte)
}

// ---------------------------------------------------------------------------------------
// Prévia e PDF

const ehTipoDocumento = (valor: unknown): valor is TipoDocumento =>
  valor === 'curriculo' || valor === 'carta'

function previa(texto: unknown, idioma: unknown, tipo: unknown): string {
  return htmlDoDocumento(
    typeof texto === 'string' ? texto : '',
    typeof idioma === 'string' ? idioma : '',
    ehTipoDocumento(tipo) ? tipo : 'curriculo'
  )
}

/** Copia o texto sem as marcações do Markdown (para colar num formulário) */
function copiar(texto: unknown): void {
  if (typeof texto === 'string') clipboard.writeText(markdownParaTexto(texto))
}

async function exportarPdf(win: BrowserWindow | null, id: unknown): Promise<ResultadoExportar> {
  try {
    const linha = linhaPorId(id)
    let texto: string
    try {
      // Datas de períodos editadas à mão também saem em MM/AAAA no PDF
      texto = normalizarDatas(await readFile(linha.file_path, 'utf8'))
    } catch {
      return { erro: 'O arquivo desta versão não foi encontrado.' }
    }
    const destino = await escolherDestinoPdf(
      win,
      'Exportar currículo em PDF',
      join(dirname(linha.file_path), nomePdf(texto, buscarVaga(linha.job_id), linha.version, 'curriculo'))
    )
    if (!destino) return { cancelado: true }

    const pdf = await gerarPdf(htmlDoDocumento(texto, linha.language, 'curriculo'))
    await writeFile(destino, pdf)
    exportados.add(destino)
    // Relê o texto do PDF como um ATS faria e confere o que pode ter se perdido
    let conferencia
    try {
      conferencia = conferirPdf(pdf, texto, listarPalavras(linha.job_id))
    } catch (erro) {
      console.error('[adaptacoes] falha ao conferir o PDF:', erro)
    }
    return { arquivo: destino, conferencia }
  } catch (erro) {
    console.error('[adaptacoes] falha ao exportar:', erro)
    return { erro: 'Não foi possível exportar o PDF.' }
  }
}

async function abrirArquivo(caminho: unknown): Promise<void> {
  if (typeof caminho === 'string' && exportados.has(caminho)) await shell.openPath(caminho)
}

async function abrirPasta(id: unknown): Promise<void> {
  await abrirPastaDoArquivo(linhaPorId(id).file_path)
}

export function registrarIpcAdaptacoes(): void {
  ipcMain.handle('adaptacoes:listar-por-vaga', (_event, vagaId: unknown) => listarPorVaga(vagaId))
  ipcMain.handle('adaptacoes:contar-por-vaga', () => contarPorVaga())
  ipcMain.handle('adaptacoes:abrir', (_event, id: unknown) => abrir(id))
  ipcMain.handle('adaptacoes:salvar', (_event, id: unknown, texto: unknown) => salvar(id, texto))
  ipcMain.handle('adaptacoes:gerar', (_event, pedido: unknown) => gerar(pedido))
  ipcMain.handle('adaptacoes:cancelar', (_event, vagaId: unknown, tipo: unknown) =>
    cancelar(vagaId, tipo)
  )
  ipcMain.handle('adaptacoes:descartar-erro', (_event, vagaId: unknown, tipo: unknown) =>
    descartarErro(vagaId, tipo)
  )
  ipcMain.handle('adaptacoes:geracoes', () => listarGeracoes())
  ipcMain.handle('adaptacoes:previa', (_event, texto: unknown, idioma: unknown, tipo: unknown) =>
    previa(texto, idioma, tipo)
  )
  ipcMain.handle('adaptacoes:palavras', (_event, vagaId: unknown) =>
    typeof vagaId === 'string' ? listarPalavras(vagaId) : []
  )
  ipcMain.handle(
    'adaptacoes:cobertura',
    (_event, vagaId: unknown, texto: unknown, fonte: unknown, tipo: unknown) =>
      cobertura(vagaId, texto, fonte, tipo)
  )
  ipcMain.handle('adaptacoes:copiar', (_event, texto: unknown) => copiar(texto))
  ipcMain.handle('adaptacoes:exportar-pdf', (event, id: unknown) =>
    exportarPdf(BrowserWindow.fromWebContents(event.sender), id)
  )
  ipcMain.handle('adaptacoes:abrir-arquivo', (_event, caminho: unknown) => abrirArquivo(caminho))
  ipcMain.handle('adaptacoes:abrir-pasta', (_event, id: unknown) => abrirPasta(id))
}
