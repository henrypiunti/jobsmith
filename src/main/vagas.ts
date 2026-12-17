// Vagas gravadas no banco SQLite (tabela jobs, ver banco.ts).
// Converte as linhas do banco (em inglês) para os tipos usados no app (em português).

import { randomUUID } from 'node:crypto'
import { ipcMain } from 'electron'
import type {
  Modalidade,
  NovaVaga,
  PaginaVagas,
  ResultadoCriarVaga,
  StatusVaga,
  Vaga,
  VagaManual
} from '../shared/vagas'
import { banco } from './banco'

interface LinhaJob {
  id: string
  source: 'manual' | 'api'
  status: 'new' | 'interested' | 'skipped'
  title: string
  company: string
  url: string
  role: string | null
  city: string | null
  state: string | null
  country: string | null
  work_mode: 'onsite' | 'hybrid' | 'remote' | null
  description: string | null
  site_name: string
  published_at: string | null
  created_at: string
}

// Valores do app (português) ↔ valores do banco (inglês)
const STATUS = { nova: 'new', interesse: 'interested', pulada: 'skipped' } as const
const MODALIDADE = { presencial: 'onsite', hibrida: 'hybrid', remota: 'remote' } as const

function inverter<T extends Record<string, string>>(mapa: T): Record<T[keyof T], keyof T> {
  return Object.fromEntries(Object.entries(mapa).map(([k, v]) => [v, k])) as Record<
    T[keyof T],
    keyof T
  >
}
const MODALIDADE_APP = inverter(MODALIDADE)

/** Chave para comparar links: ignora #âncora, parâmetros utm_* e barra final. */
function chaveUrl(url: string): string {
  try {
    const u = new URL(url)
    u.hash = ''
    for (const param of [...u.searchParams.keys()]) {
      if (param.toLowerCase().startsWith('utm_')) u.searchParams.delete(param)
    }
    return u.toString().replace(/\/$/, '').toLowerCase()
  } catch {
    return url.trim().toLowerCase()
  }
}

/** Nome do site a partir do link, ex.: "https://www.linkedin.com/jobs/1" → "linkedin.com" */
function nomeDoSite(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function paraVaga(linha: LinhaJob): Vaga {
  return {
    id: linha.id,
    origem: linha.source,
    titulo: linha.title,
    cargo: linha.role ?? '',
    empresa: linha.company,
    pais: linha.country ?? '',
    estado: linha.state ?? '',
    cidade: linha.city ?? '',
    modalidade: linha.work_mode ? MODALIDADE_APP[linha.work_mode] : null,
    publicadaEm: linha.published_at ?? linha.created_at,
    descricao: linha.description ?? '',
    site: { nome: linha.site_name, url: linha.url }
  }
}

function paraVagaManual(linha: LinhaJob): VagaManual {
  return {
    id: linha.id,
    origem: 'manual',
    titulo: linha.title,
    empresa: linha.company,
    url: linha.url,
    ...(linha.role && { cargo: linha.role }),
    ...(linha.city && { cidade: linha.city }),
    ...(linha.state && { estado: linha.state }),
    ...(linha.country && { pais: linha.country }),
    ...(linha.work_mode && { modalidade: MODALIDADE_APP[linha.work_mode] }),
    ...(linha.description && { descricao: linha.description }),
    site: { nome: linha.site_name, url: linha.url },
    criadaEm: linha.created_at
  }
}

// Validação do que chega da tela pelo IPC
const texto = (valor: unknown): string | null =>
  typeof valor === 'string' && valor.trim() ? valor.trim() : null

function lerStatus(valor: unknown): (typeof STATUS)[StatusVaga] {
  if (typeof valor !== 'string' || !(valor in STATUS)) throw new Error('Status inválido.')
  return STATUS[valor as StatusVaga]
}

function lerNovaVaga(dados: unknown): NovaVaga {
  const d = (typeof dados === 'object' && dados !== null ? dados : {}) as Record<string, unknown>
  const titulo = texto(d.titulo)
  const empresa = texto(d.empresa)
  const url = texto(d.url)
  if (!titulo || !empresa) throw new Error('Título e empresa são obrigatórios.')
  if (!url) throw new Error('O link da vaga é obrigatório.')

  return {
    titulo,
    empresa,
    url,
    cargo: texto(d.cargo) ?? undefined,
    cidade: texto(d.cidade) ?? undefined,
    estado: texto(d.estado) ?? undefined,
    pais: texto(d.pais) ?? undefined,
    modalidade:
      typeof d.modalidade === 'string' && d.modalidade in MODALIDADE
        ? (d.modalidade as Modalidade)
        : undefined,
    descricao: texto(d.descricao) ?? undefined
  }
}

/** Vagas das integrações (sem as puladas), das mais recentes para as mais antigas. */
function listar(page: unknown, pageSize: unknown): PaginaVagas {
  const pagina = Number.isInteger(page) && (page as number) > 0 ? (page as number) : 1
  const tamanho =
    Number.isInteger(pageSize) && (pageSize as number) > 0 ? Math.min(pageSize as number, 100) : 10

  const { total } = banco()
    .prepare("SELECT COUNT(*) AS total FROM jobs WHERE source = 'api' AND status != 'skipped'")
    .get() as { total: number }
  const linhas = banco()
    .prepare(
      `SELECT * FROM jobs WHERE source = 'api' AND status != 'skipped'
       ORDER BY COALESCE(published_at, created_at) DESC LIMIT ? OFFSET ?`
    )
    .all(tamanho, (pagina - 1) * tamanho) as unknown as LinhaJob[]

  return { items: linhas.map(paraVaga), total, page: pagina, pageSize: tamanho }
}

function idsPorStatus(status: unknown): string[] {
  const linhas = banco()
    .prepare('SELECT id FROM jobs WHERE status = ? ORDER BY status_changed_at DESC')
    .all(lerStatus(status)) as { id: string }[]
  return linhas.map((linha) => linha.id)
}

function alterarStatus(id: unknown, status: unknown): void {
  if (typeof id !== 'string') throw new Error('Vaga inválida.')
  banco()
    .prepare('UPDATE jobs SET status = ?, status_changed_at = ? WHERE id = ?')
    .run(lerStatus(status), new Date().toISOString(), id)
}

/** Vagas de interesse (Selecionadas), das marcadas mais recentemente para as mais antigas. */
function listarSelecionadas(): Vaga[] {
  const linhas = banco()
    .prepare("SELECT * FROM jobs WHERE status = 'interested' ORDER BY status_changed_at DESC")
    .all() as unknown as LinhaJob[]
  return linhas.map(paraVaga)
}

/** Vaga pelo id (usada pela adaptação de currículo), ou null */
export function buscarVaga(id: string): Vaga | null {
  const linha = banco().prepare('SELECT * FROM jobs WHERE id = ?').get(id) as unknown as
    | LinhaJob
    | undefined
  return linha ? paraVaga(linha) : null
}

function buscarLinhaPorUrl(url: string): LinhaJob | undefined {
  return banco().prepare('SELECT * FROM jobs WHERE url_key = ?').get(chaveUrl(url)) as
    | LinhaJob
    | undefined
}

/** Vaga já salva com este link (manual ou das integrações), ou null. */
function buscarPorUrl(url: unknown): VagaManual | Vaga | null {
  if (typeof url !== 'string') return null
  const linha = buscarLinhaPorUrl(url)
  if (!linha) return null
  return linha.source === 'manual' ? paraVagaManual(linha) : paraVaga(linha)
}

/** Cria uma vaga manual; ela já entra com status "interesse" (aparece em Selecionadas). */
function criar(dados: unknown): ResultadoCriarVaga {
  const vaga = lerNovaVaga(dados)
  if (buscarLinhaPorUrl(vaga.url)) return { duplicada: true }

  const agora = new Date().toISOString()
  const id = randomUUID()
  banco()
    .prepare(
      `INSERT INTO jobs (
        id, source, status, title, company, url, url_key, role, city, state, country,
        work_mode, description, site_name, created_at, status_changed_at
      ) VALUES (?, 'manual', 'interested', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      vaga.titulo,
      vaga.empresa,
      vaga.url,
      chaveUrl(vaga.url),
      vaga.cargo ?? null,
      vaga.cidade ?? null,
      vaga.estado ?? null,
      vaga.pais ?? null,
      vaga.modalidade ? MODALIDADE[vaga.modalidade] : null,
      vaga.descricao ?? null,
      nomeDoSite(vaga.url),
      agora,
      agora
    )

  const linha = banco().prepare('SELECT * FROM jobs WHERE id = ?').get(id) as unknown as LinhaJob
  return { vaga: paraVagaManual(linha) }
}

function listarManuais(): VagaManual[] {
  const linhas = banco()
    .prepare("SELECT * FROM jobs WHERE source = 'manual' ORDER BY created_at DESC")
    .all() as unknown as LinhaJob[]
  return linhas.map(paraVagaManual)
}

export function registrarIpcVagas(): void {
  ipcMain.handle('vagas:listar', (_event, page: unknown, pageSize: unknown) =>
    listar(page, pageSize)
  )
  ipcMain.handle('vagas:listar-selecionadas', () => listarSelecionadas())
  ipcMain.handle('vagas:ids-por-status', (_event, status: unknown) => idsPorStatus(status))
  ipcMain.handle('vagas:alterar-status', (_event, id: unknown, status: unknown) =>
    alterarStatus(id, status)
  )
  ipcMain.handle('vagas:buscar-por-url', (_event, url: unknown) => buscarPorUrl(url))
  ipcMain.handle('vagas:criar', (_event, dados: unknown) => criar(dados))
  ipcMain.handle('vagas:listar-manuais', () => listarManuais())
}
