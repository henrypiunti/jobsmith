// Vagas FICTÍCIAS (mock) para a fase de front-end.
// Quando o backend estiver pronto, substitua apenas as implementações abaixo,
// mantendo as assinaturas — as telas não precisam mudar.

export type Modalidade = 'presencial' | 'hibrida' | 'remota'
export type Moeda = 'BRL' | 'USD' | 'EUR'
export type PeriodoSalario = 'mes' | 'ano'

export interface Salario {
  min: number
  max?: number
  moeda: Moeda // moeda do país da vaga
  periodo: PeriodoSalario
}

export interface Vaga {
  id: string
  titulo: string // nome do anúncio, ex.: "Desenvolvedor Front-end React Sênior"
  cargo: string // função geral, ex.: "Desenvolvedor"
  empresa: string
  pais: string
  estado: string
  cidade: string
  modalidade: Modalidade
  salario: Salario | null // null = "A combinar"
  publicadaEm: string // ISO 8601
  descricao: string
  site: { nome: string; url: string } // onde a vaga foi encontrada
}

export interface PaginaVagas {
  items: Vaga[]
  total: number
  page: number
  pageSize: number
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Vagas vindas das integrações. Vazio até o backend existir.
const VAGAS: Vaga[] = []

// Interesses registrados e vagas puladas (em memória enquanto não há backend)
const interesses = new Set<string>()
const puladas = new Set<string>()

/** Lista vagas paginadas (sem as puladas), das mais recentes para as mais antigas. */
export async function listarVagas(page = 1, pageSize = 10): Promise<PaginaVagas> {
  await delay(500)
  const visiveis = VAGAS.filter((vaga) => !puladas.has(vaga.id)).sort((a, b) =>
    b.publicadaEm.localeCompare(a.publicadaEm)
  )
  const inicio = (page - 1) * pageSize
  return { items: visiveis.slice(inicio, inicio + pageSize), total: visiveis.length, page, pageSize }
}

/** Esconde a vaga da listagem (lida e descartada). */
export async function pularVaga(vagaId: string): Promise<void> {
  await delay(300)
  puladas.add(vagaId)
}

export async function desfazerPularVaga(vagaId: string): Promise<void> {
  await delay(300)
  puladas.delete(vagaId)
}

export async function listarInteresses(): Promise<string[]> {
  return [...interesses]
}

export async function registrarInteresse(vagaId: string): Promise<void> {
  await delay(400)
  interesses.add(vagaId)
}

export async function removerInteresse(vagaId: string): Promise<void> {
  await delay(400)
  interesses.delete(vagaId)
}

// ---------------------------------------------------------------------------
// Vagas criadas manualmente pelo navegador integrado (sites sem API oficial).
// Só título e empresa são obrigatórios; ao criar, a vaga já entra em Selecionadas.

export interface NovaVaga {
  titulo: string
  empresa: string
  url: string // página da vaga no site de origem
  cargo?: string
  cidade?: string
  estado?: string
  pais?: string
  modalidade?: Modalidade
  salario?: Salario | null
  descricao?: string
}

export interface VagaManual extends NovaVaga {
  id: string
  origem: 'manual'
  site: { nome: string; url: string }
  criadaEm: string // ISO 8601
}

export class VagaDuplicadaError extends Error {
  constructor() {
    super('Você já salvou esta vaga.')
  }
}

const vagasManuais: VagaManual[] = []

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

/** Vaga já salva com este link (manual ou da busca), ou null. */
export async function buscarVagaPorUrl(url: string): Promise<VagaManual | Vaga | null> {
  const chave = chaveUrl(url)
  return (
    vagasManuais.find((vaga) => chaveUrl(vaga.url) === chave) ??
    VAGAS.find((vaga) => interesses.has(vaga.id) && chaveUrl(vaga.site.url) === chave) ??
    null
  )
}

export async function criarVaga(dados: NovaVaga): Promise<VagaManual> {
  await delay(400) // simula a latência da rede

  const titulo = dados.titulo.trim()
  const empresa = dados.empresa.trim()
  if (!titulo || !empresa) throw new Error('Título e empresa são obrigatórios.')
  if (await buscarVagaPorUrl(dados.url)) throw new VagaDuplicadaError()

  const vaga: VagaManual = {
    ...dados,
    titulo,
    empresa,
    id: `manual-${crypto.randomUUID()}`,
    origem: 'manual',
    site: { nome: nomeDoSite(dados.url), url: dados.url },
    criadaEm: new Date().toISOString()
  }
  vagasManuais.unshift(vaga)
  interesses.add(vaga.id) // já aparece em Selecionadas
  return vaga
}

export async function listarVagasManuais(): Promise<VagaManual[]> {
  return [...vagasManuais]
}
