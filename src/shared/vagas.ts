// Tipos das vagas, compartilhados entre o processo principal (src/main/vagas.ts), o preload
// e a tela (src/renderer/src/services/vagas.ts). Só tipos: nada aqui vai para o código final.

export type Modalidade = 'presencial' | 'hibrida' | 'remota'
/** nova: ainda não avaliada · interesse: aparece em Selecionadas · pulada: sai da listagem */
export type StatusVaga = 'nova' | 'interesse' | 'pulada'

/** Filtro da listagem pela data de cadastro: hoje, últimos 7 ou 30 dias (contando hoje) */
export type PeriodoCadastro = 'todas' | 'hoje' | '7dias' | '30dias'

export interface Vaga {
  id: string
  origem: 'manual' | 'api' // manual = criada pelo navegador integrado
  titulo: string // nome do anúncio, ex.: "Desenvolvedor Front-end React Sênior"
  cargo: string // função geral, ex.: "Desenvolvedor" (vazio se não informado)
  empresa: string
  pais: string
  estado: string
  cidade: string
  modalidade: Modalidade | null // null = não informada
  publicadaEm: string // ISO 8601 (nas vagas manuais, a data em que foi salva)
  descricao: string
  site: { nome: string; url: string } // onde a vaga foi encontrada
}

export interface PaginaVagas {
  items: Vaga[]
  total: number
  page: number
  pageSize: number
}

/** Dados de uma vaga criada manualmente pelo navegador integrado */
export interface NovaVaga {
  titulo: string
  empresa: string
  url: string // página da vaga no site de origem
  cargo?: string
  cidade?: string
  estado?: string
  pais?: string
  modalidade?: Modalidade
  descricao?: string
}

/** Campos que podem ser editados numa vaga (o link não muda) */
export type EdicaoVaga = Omit<NovaVaga, 'url'>

export interface VagaManual extends NovaVaga {
  id: string
  origem: 'manual'
  site: { nome: string; url: string }
  criadaEm: string // ISO 8601
}

/** Resultado de criar uma vaga: a vaga criada ou o aviso de que o link já foi salvo */
export type ResultadoCriarVaga = { vaga: VagaManual } | { duplicada: true }
