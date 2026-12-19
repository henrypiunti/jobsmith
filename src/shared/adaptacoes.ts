// Tipos dos currículos adaptados, compartilhados entre o processo principal
// (src/main/adaptacoes.ts), o preload e a tela (src/renderer/src/services/adaptacoes.ts). Só tipos.

import type { Vaga } from './vagas'

/** Uma mudança feita no currículo para a vaga, com o motivo */
export interface Mudanca {
  mudanca: string
  motivo: string
}

/**
 * Uma versão do currículo adaptado para uma vaga. O texto (Markdown) fica num arquivo
 * na pasta Jobsmith/adaptados; aqui ficam os dados da geração.
 */
export interface Adaptacao {
  id: number
  vagaId: string
  /** 1, 2, 3... por vaga */
  versao: number
  /** Nome do arquivo do currículo usado como base (na pasta de currículos) */
  curriculoBase: string
  /** Instrução livre dada pela pessoa ao gerar, ou null */
  instrucao: string | null
  /** Idioma do currículo adaptado, ex.: "pt-BR", "en" */
  idioma: string
  /** Caminho absoluto do arquivo .md */
  arquivo: string
  mudancas: Mudanca[]
  /** O que saiu ou foi resumido em relação ao original */
  cortes: string[]
  /** O que a vaga pede e o currículo não mostra (só aviso) */
  lacunas: string[]
  criadaEm: string // ISO 8601
}

/** Versão aberta para revisão: os dados, o texto atual do arquivo e o texto do original */
export interface AdaptacaoAberta extends Adaptacao {
  texto: string
  original: string
}

export type ResultadoAbrir = { adaptacao: AdaptacaoAberta } | { erro: string }

/** O que é gerado pelo Claude Code para uma vaga */
export type TipoGeracao = 'curriculo' | 'carta'

/** Geração em andamento ou que falhou (a que termina bem sai da lista); uma por vaga e tipo */
export type Geracao = { vagaId: string; tituloVaga: string; tipo: TipoGeracao } & (
  | { status: 'gerando'; iniciadaEm: string }
  | { status: 'erro'; erro: string }
)

/** Aviso de geração concluída, com a vaga para abrir a revisão */
export type GeracaoConcluida = { vaga: Vaga } & (
  | { tipo: 'curriculo'; adaptacao: Adaptacao }
  | { tipo: 'carta'; carta: Carta }
)

export interface PedidoGeracao {
  vagaId: string
  curriculoBase: string
  instrucao?: string
  /** Passa as skills adicionadas à mão no perfil para o Claude Code (padrão: true) */
  usarSkills?: boolean
}

/** Pedido de carta: a versão do currículo adaptado que serve de fonte e a instrução */
export interface PedidoCarta {
  adaptacaoId: number
  instrucao?: string
}

export type ResultadoGerar = { iniciada: true } | { erro: string }

/** Resultado de exportar um PDF; no currículo, vem também a conferência da leitura (ATS) */
export type ResultadoExportar =
  | { arquivo: string; conferencia?: ConferenciaPdf }
  | { cancelado: true }
  | { erro: string }

// ---------------------------------------------------------------------------------------
// Palavras-chave da vaga

/** tecnologia (ex.: PHP, Docker) · competencia (ex.: code review) · cargo (função e nível) */
export type TipoPalavraChave = 'tecnologia' | 'competencia' | 'cargo'

/** Palavra-chave da vaga, extraída uma vez por vaga e reusada em todas as gerações */
export interface PalavraChave {
  termo: string
  /** Outras grafias aceitas (ex.: "Node" para "Node.js") */
  variacoes: string[]
  tipo: TipoPalavraChave
  /** Requisito (true) ou diferencial (false) */
  obrigatoria: boolean
}

/**
 * Situação de uma palavra-chave num texto: usada nele; não usada, mas presente na fonte
 * (o currículo original, para o currículo; o currículo adaptado, para a carta); ou lacuna
 * (a pessoa não mostra ter isso)
 */
export type EstadoPalavraChave = 'usada' | 'na-fonte' | 'lacuna'

export interface ItemCobertura extends PalavraChave {
  estado: EstadoPalavraChave
}

/** Cobertura das palavras-chave, calculada pelo app (nunca pelo que o Claude diz ter usado) */
export interface Cobertura {
  itens: ItemCobertura[]
  /** 0 a 100; requisitos pesam o dobro dos diferenciais */
  percentual: number
  /** Quantas são usadas, de todas e das que a pessoa tem (usadas + na fonte) */
  usadas: number
  total: number
  possiveis: number
}

// ---------------------------------------------------------------------------------------
// Conferência do PDF (o app relê o texto do PDF exportado, como um ATS faria)

export interface ConferenciaPdf {
  /** Nenhum aviso */
  ok: boolean
  paginas: number
  /** Títulos de seção encontrados no texto do PDF */
  secoes: string[]
  /** Palavras-chave usadas no texto lido do PDF */
  palavrasLidas: number
  palavrasTotal: number
  avisos: string[]
}

// ---------------------------------------------------------------------------------------
// Carta de apresentação

export interface Carta {
  id: number
  vagaId: string
  versao: number
  /** Versão do currículo adaptado usada como fonte (null se ela foi apagada) */
  adaptacaoId: number | null
  instrucao: string | null
  idioma: string
  /** Caminho absoluto do arquivo .md */
  arquivo: string
  criadaEm: string // ISO 8601
}

export interface CartaAberta extends Carta {
  texto: string
  /** Texto do currículo adaptado de origem, para comparar as palavras-chave */
  textoCurriculo: string
}

export type ResultadoAbrirCarta = { carta: CartaAberta } | { erro: string }
