// Currículos adaptados por vaga. O Claude Code lê o currículo base e a vaga e escreve uma
// versão adaptada, sem inventar nada. Cada geração é uma versão nova da vaga; o texto fica em
// Documentos/Jobsmith/adaptados e os dados no banco (ver src/main/adaptacoes.ts).
// A geração roda no processo principal: gerarAdaptacao() responde na hora e o andamento chega
// por aoMudarGeracoes() e aoConcluirAdaptacao().

import type {
  Adaptacao,
  AdaptacaoAberta,
  Geracao,
  GeracaoConcluida,
  ResultadoExportar,
  ResultadoGerar
} from '../../../shared/adaptacoes'

export type {
  Adaptacao,
  AdaptacaoAberta,
  Geracao,
  GeracaoConcluida,
  Mudanca,
  ResultadoExportar
} from '../../../shared/adaptacoes'

/** Versões do currículo adaptado para a vaga, da mais recente para a mais antiga */
export function listarAdaptacoes(vagaId: string): Promise<Adaptacao[]> {
  return window.api.adaptacoes.listarPorVaga(vagaId)
}

/** Quantas versões cada vaga tem (só as vagas com alguma) */
export function contarAdaptacoes(): Promise<Record<string, number>> {
  return window.api.adaptacoes.contarPorVaga()
}

/** Abre uma versão para revisão: os dados, o texto do arquivo e o texto do original */
export async function abrirAdaptacao(id: number): Promise<AdaptacaoAberta> {
  const resultado = await window.api.adaptacoes.abrir(id)
  if ('erro' in resultado) throw new Error(resultado.erro)
  return resultado.adaptacao
}

/** Grava o texto editado no arquivo da versão */
export function salvarAdaptacao(id: number, texto: string): Promise<void> {
  return window.api.adaptacoes.salvar(id, texto)
}

export function gerarAdaptacao(
  vagaId: string,
  curriculoBase: string,
  instrucao?: string
): Promise<ResultadoGerar> {
  return window.api.adaptacoes.gerar({ vagaId, curriculoBase, instrucao })
}

export function cancelarAdaptacao(vagaId: string): Promise<void> {
  return window.api.adaptacoes.cancelar(vagaId)
}

/** Tira o aviso de erro da última tentativa da vaga */
export function descartarErroAdaptacao(vagaId: string): Promise<void> {
  return window.api.adaptacoes.descartarErro(vagaId)
}

/** Gerações em andamento e as que falharam (as concluídas saem da lista) */
export function listarGeracoes(): Promise<Geracao[]> {
  return window.api.adaptacoes.geracoes()
}

/** Retorna a função para cancelar a inscrição */
export function aoMudarGeracoes(callback: (geracoes: Geracao[]) => void): () => void {
  return window.api.adaptacoes.aoMudarGeracoes(callback)
}

/** Retorna a função para cancelar a inscrição */
export function aoConcluirAdaptacao(callback: (concluida: GeracaoConcluida) => void): () => void {
  return window.api.adaptacoes.aoConcluir(callback)
}

/** HTML da página do currículo (o mesmo do PDF), para a prévia */
export function previaAdaptacao(texto: string, idioma: string): Promise<string> {
  return window.api.adaptacoes.previa(texto, idioma)
}

/** Pergunta onde salvar e gera o PDF (A4) do texto salvo da versão */
export function exportarPdf(id: number): Promise<ResultadoExportar> {
  return window.api.adaptacoes.exportarPdf(id)
}

/** Abre um PDF exportado no visualizador do sistema */
export function abrirPdf(caminho: string): Promise<void> {
  return window.api.adaptacoes.abrirArquivo(caminho)
}

export function abrirPastaAdaptacao(id: number): Promise<void> {
  return window.api.adaptacoes.abrirPasta(id)
}
