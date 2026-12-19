// Currículos adaptados por vaga. O Claude Code lê o currículo base e a vaga e escreve uma
// versão adaptada, sem inventar nada. Cada geração é uma versão nova da vaga; o texto fica em
// Documentos/Jobsmith/adaptados e os dados no banco (ver src/main/adaptacoes.ts).
// A geração roda no processo principal: gerarAdaptacao() responde na hora e o andamento chega
// por aoMudarGeracoes() e aoConcluirAdaptacao(). As cartas de apresentação (ver cartas.ts)
// usam os mesmos eventos, com tipo "carta".

import type {
  Adaptacao,
  AdaptacaoAberta,
  Cobertura,
  Geracao,
  GeracaoConcluida,
  PalavraChave,
  ResultadoExportar,
  ResultadoGerar,
  TipoGeracao
} from '../../../shared/adaptacoes'

export type {
  Adaptacao,
  AdaptacaoAberta,
  Cobertura,
  ConferenciaPdf,
  EstadoPalavraChave,
  Geracao,
  GeracaoConcluida,
  ItemCobertura,
  Mudanca,
  PalavraChave,
  ResultadoExportar,
  TipoGeracao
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

/** `usarSkills`: passa as skills adicionadas à mão no perfil (padrão: sim) */
export function gerarAdaptacao(
  vagaId: string,
  curriculoBase: string,
  instrucao?: string,
  usarSkills = true
): Promise<ResultadoGerar> {
  return window.api.adaptacoes.gerar({ vagaId, curriculoBase, instrucao, usarSkills })
}

/** Cancela a geração em andamento (do currículo ou da carta) da vaga */
export function cancelarGeracao(vagaId: string, tipo: TipoGeracao): Promise<void> {
  return window.api.adaptacoes.cancelar(vagaId, tipo)
}

/** Tira o aviso de erro da última tentativa da vaga */
export function descartarErroGeracao(vagaId: string, tipo: TipoGeracao): Promise<void> {
  return window.api.adaptacoes.descartarErro(vagaId, tipo)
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

/** HTML da página do currículo ou da carta (o mesmo do PDF), para a prévia */
export function previaDocumento(texto: string, idioma: string, tipo: TipoGeracao): Promise<string> {
  return window.api.adaptacoes.previa(texto, idioma, tipo)
}

/** Palavras-chave da vaga (vazio enquanto ela não tem nenhuma adaptação) */
export function palavrasDaVaga(vagaId: string): Promise<PalavraChave[]> {
  return window.api.adaptacoes.palavras(vagaId)
}

/**
 * Cobertura das palavras-chave da vaga em `texto`, calculada pelo app. `fonte` é o texto de
 * onde ele saiu; no currículo (`tipo`), as skills adicionadas à mão no perfil também contam
 * como fonte. null se a vaga ainda não tem palavras-chave.
 */
export function calcularCobertura(
  vagaId: string,
  texto: string,
  fonte: string,
  tipo: TipoGeracao
): Promise<Cobertura | null> {
  return window.api.adaptacoes.cobertura(vagaId, texto, fonte, tipo)
}

/** Copia o texto sem as marcações do Markdown, pronto para colar num formulário */
export function copiarTexto(texto: string): Promise<void> {
  return window.api.adaptacoes.copiar(texto)
}

/** Pergunta onde salvar, gera o PDF (A4) do texto salvo da versão e confere a leitura (ATS) */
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
