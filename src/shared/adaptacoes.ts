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

/** Geração em andamento ou que falhou (a que termina bem sai da lista) */
export type Geracao = { vagaId: string; tituloVaga: string } & (
  | { status: 'gerando'; iniciadaEm: string }
  | { status: 'erro'; erro: string }
)

/** Aviso de geração concluída, com a vaga para abrir a revisão */
export interface GeracaoConcluida {
  adaptacao: Adaptacao
  vaga: Vaga
}

export interface PedidoGeracao {
  vagaId: string
  curriculoBase: string
  instrucao?: string
}

export type ResultadoGerar = { iniciada: true } | { erro: string }

export type ResultadoExportar = { arquivo: string } | { cancelado: true } | { erro: string }
