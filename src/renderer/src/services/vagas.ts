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
const diasAtras = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString()

const VAGAS: Vaga[] = [
  {
    id: '1',
    titulo: 'Desenvolvedor Front-end React Pleno',
    cargo: 'Desenvolvedor',
    empresa: 'Lumen Tech',
    pais: 'Brasil',
    estado: 'SP',
    cidade: 'São Paulo',
    modalidade: 'hibrida',
    salario: { min: 7000, max: 9500, moeda: 'BRL', periodo: 'mes' },
    publicadaEm: diasAtras(1),
    descricao: `A Lumen Tech está buscando uma pessoa desenvolvedora front-end para evoluir nossa plataforma de gestão financeira usada por milhares de pequenas empresas.

Responsabilidades
• Desenvolver novas funcionalidades em React e TypeScript
• Colaborar com design e produto na definição de soluções
• Garantir qualidade com testes automatizados e code review

Requisitos
• Experiência sólida com React, TypeScript e CSS moderno
• Familiaridade com consumo de APIs REST
• Boa comunicação e trabalho em equipe

Diferenciais
• Experiência com Tailwind CSS e design systems
• Conhecimento em testes com Testing Library

Modelo híbrido: 2 dias por semana no escritório, na Av. Paulista.`,
    site: { nome: 'LinkedIn', url: 'https://www.linkedin.com/jobs/' }
  },
  {
    id: '2',
    titulo: 'Senior Software Engineer — Platform',
    cargo: 'Engenheiro de Software',
    empresa: 'Nimbus Software',
    pais: 'Estados Unidos',
    estado: 'CA',
    cidade: 'San Francisco',
    modalidade: 'remota',
    salario: { min: 140000, max: 175000, moeda: 'USD', periodo: 'ano' },
    publicadaEm: diasAtras(3),
    descricao: `A Nimbus Software desenvolve infraestrutura de nuvem para times de engenharia e procura uma pessoa engenheira sênior para o time de Plataforma.

Responsabilidades
• Projetar e manter serviços distribuídos de alta disponibilidade
• Melhorar a experiência de desenvolvimento dos times internos
• Mentorar pessoas engenheiras mais júnior

Requisitos
• 5+ anos de experiência com desenvolvimento back-end
• Experiência com Go ou Node.js e Kubernetes
• Inglês fluente

Vaga 100% remota, com sobreposição de pelo menos 4 horas com o fuso do Pacífico.`,
    site: { nome: 'Indeed', url: 'https://www.indeed.com/' }
  },
  {
    id: '3',
    titulo: 'Analista de Dados Júnior',
    cargo: 'Analista de Dados',
    empresa: 'Atlas Dados',
    pais: 'Brasil',
    estado: 'MG',
    cidade: 'Belo Horizonte',
    modalidade: 'presencial',
    salario: null,
    publicadaEm: diasAtras(5),
    descricao: `Estamos ampliando o time de inteligência de dados e buscamos uma pessoa analista em início de carreira, com vontade de aprender.

Responsabilidades
• Construir e manter dashboards de acompanhamento
• Apoiar as áreas de negócio com análises e relatórios
• Garantir a qualidade e a consistência dos dados

Requisitos
• Conhecimento em SQL e Excel
• Noções de Python ou R
• Curiosidade e pensamento analítico

Oferecemos plano de desenvolvimento, mentoria e auxílio para cursos.`,
    site: { nome: 'Gupy', url: 'https://www.gupy.io/' }
  },
  {
    id: '4',
    titulo: 'Desenvolvedor Back-end Node.js',
    cargo: 'Desenvolvedor',
    empresa: 'Órbita Labs',
    pais: 'Portugal',
    estado: 'Lisboa',
    cidade: 'Lisboa',
    modalidade: 'hibrida',
    salario: { min: 2800, max: 3500, moeda: 'EUR', periodo: 'mes' },
    publicadaEm: diasAtras(8),
    descricao: `A Órbita Labs cria produtos digitais para o setor de mobilidade na Europa e procura uma pessoa desenvolvedora back-end.

Responsabilidades
• Desenvolver APIs em Node.js e TypeScript
• Modelar bancos de dados relacionais (PostgreSQL)
• Participar das decisões de arquitetura

Requisitos
• Experiência com Node.js, TypeScript e PostgreSQL
• Conhecimento de mensageria (filas e eventos)
• Disponibilidade para residir em Lisboa (apoiamos com o visto)

Modelo híbrido: 3 dias por semana no escritório.`,
    site: { nome: 'Glassdoor', url: 'https://www.glassdoor.com/' }
  },
  {
    id: '5',
    titulo: 'Product Designer Pleno',
    cargo: 'Designer de Produto',
    empresa: 'Vértice Pagamentos',
    pais: 'Brasil',
    estado: 'SC',
    cidade: 'Florianópolis',
    modalidade: 'remota',
    salario: { min: 8000, max: 10000, moeda: 'BRL', periodo: 'mes' },
    publicadaEm: diasAtras(12),
    descricao: `Buscamos uma pessoa designer de produto para o time de experiência do lojista, responsável pelo app usado por milhares de comerciantes.

Responsabilidades
• Conduzir o processo de design de ponta a ponta
• Realizar pesquisas e testes de usabilidade
• Evoluir nosso design system em conjunto com o front-end

Requisitos
• Portfólio com casos de produtos digitais
• Domínio de Figma e prototipação
• Experiência com pesquisa com usuários

Vaga remota para todo o Brasil.`,
    site: { nome: 'LinkedIn', url: 'https://www.linkedin.com/jobs/' }
  }
]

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
