// Cartas de apresentação por vaga. O Claude Code escreve a carta a partir de uma versão do
// currículo adaptado e da vaga, sem inventar nada. Cada geração é uma versão nova; o texto fica
// em Documentos/Jobsmith/adaptados, ao lado do currículo (ver src/main/cartas.ts).
// gerarCarta() responde na hora; o andamento chega pelos eventos de services/adaptacoes.ts
// (aoMudarGeracoes e aoConcluirAdaptacao, com tipo "carta").

import type {
  Carta,
  CartaAberta,
  ResultadoExportar,
  ResultadoGerar
} from '../../../shared/adaptacoes'

export type { Carta, CartaAberta } from '../../../shared/adaptacoes'

/** Versões da carta da vaga, da mais recente para a mais antiga */
export function listarCartas(vagaId: string): Promise<Carta[]> {
  return window.api.cartas.listarPorVaga(vagaId)
}

/** Quantas versões de carta cada vaga tem (só as vagas com alguma) */
export function contarCartas(): Promise<Record<string, number>> {
  return window.api.cartas.contarPorVaga()
}

/** Abre uma versão: os dados, o texto e o currículo adaptado de onde ela saiu */
export async function abrirCarta(id: number): Promise<CartaAberta> {
  const resultado = await window.api.cartas.abrir(id)
  if ('erro' in resultado) throw new Error(resultado.erro)
  return resultado.carta
}

export function salvarCarta(id: number, texto: string): Promise<void> {
  return window.api.cartas.salvar(id, texto)
}

/** Gera uma carta a partir da versão `adaptacaoId` do currículo adaptado */
export function gerarCarta(adaptacaoId: number, instrucao?: string): Promise<ResultadoGerar> {
  return window.api.cartas.gerar({ adaptacaoId, instrucao })
}

export function exportarCartaPdf(id: number): Promise<ResultadoExportar> {
  return window.api.cartas.exportarPdf(id)
}

export function abrirPastaCarta(id: number): Promise<void> {
  return window.api.cartas.abrirPasta(id)
}
