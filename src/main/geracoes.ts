// Andamento das gerações (currículo adaptado e carta, ver adaptacoes.ts e cartas.ts). A geração
// roda aqui no processo principal, sem travar a tela: a tela pede, recebe na hora "iniciada" e
// acompanha pelos eventos adaptacoes:geracoes (em andamento e erros) e adaptacoes:concluida.
// Pode haver uma geração por vaga e tipo (currículo ou carta) ao mesmo tempo.

import { BrowserWindow } from 'electron'
import type { Geracao, GeracaoConcluida, ResultadoGerar, TipoGeracao } from '../shared/adaptacoes'
import type { Vaga } from '../shared/vagas'
import { ErroCancelado, ErroClaude } from './claude'

// Ler um PDF e escrever duas páginas de Markdown leva mais que a extração de skills
export const TEMPO_LIMITE = 8 * 60 * 1000
const TAMANHO_INSTRUCAO = 1000

/** Pedido da pessoa para a geração, sem espaços nas pontas e com tamanho limitado (vazio = nenhum) */
export function lerInstrucao(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim()
    ? valor.trim().slice(0, TAMANHO_INSTRUCAO)
    : undefined
}

// Gerações por vaga e tipo: chave "tipo:vagaId"
const geracoes = new Map<string, Geracao>()
const controles = new Map<string, AbortController>()
const chave = (tipo: TipoGeracao, vagaId: string): string => `${tipo}:${vagaId}`

function enviar(canal: string, dados: unknown): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(canal, dados)
  }
}

function avisarGeracoes(): void {
  enviar('adaptacoes:geracoes', [...geracoes.values()])
}

/**
 * Começa uma geração (currículo ou carta) da vaga em segundo plano e avisa a tela do andamento.
 * `executar` faz o trabalho e devolve o aviso de concluída; erros com mensagem pronta
 * (ErroClaude) aparecem como estão.
 */
export function iniciarGeracao(
  vaga: Vaga,
  tipo: TipoGeracao,
  executar: (sinal: AbortSignal) => Promise<GeracaoConcluida>
): ResultadoGerar {
  const k = chave(tipo, vaga.id)
  if (geracoes.get(k)?.status === 'gerando') {
    return {
      erro:
        tipo === 'carta'
          ? 'Já existe uma carta sendo gerada para esta vaga.'
          : 'Já existe uma adaptação em andamento para esta vaga.'
    }
  }
  const controle = new AbortController()
  controles.set(k, controle)
  const base = { vagaId: vaga.id, tituloVaga: vaga.titulo, tipo }
  geracoes.set(k, { ...base, status: 'gerando', iniciadaEm: new Date().toISOString() })
  avisarGeracoes()

  executar(controle.signal)
    .then((concluida) => {
      geracoes.delete(k)
      enviar('adaptacoes:concluida', concluida)
    })
    .catch((erro) => {
      if (erro instanceof ErroCancelado) {
        geracoes.delete(k)
      } else {
        if (!(erro instanceof ErroClaude)) console.error(`[adaptacoes] falha na geração (${tipo}):`, erro)
        const mensagem =
          erro instanceof ErroClaude
            ? erro.message
            : tipo === 'carta'
              ? 'Não foi possível gerar a carta.'
              : 'Não foi possível adaptar o currículo.'
        geracoes.set(k, { ...base, status: 'erro', erro: mensagem })
      }
    })
    .finally(() => {
      if (controles.get(k) === controle) controles.delete(k)
      avisarGeracoes()
    })

  return { iniciada: true }
}

export const ehTipoGeracao = (valor: unknown): valor is TipoGeracao =>
  valor === 'curriculo' || valor === 'carta'

export function cancelar(vagaId: unknown, tipo: unknown): void {
  if (typeof vagaId === 'string' && ehTipoGeracao(tipo)) controles.get(chave(tipo, vagaId))?.abort()
}

/** Tira o erro da última tentativa (a pessoa já viu) */
export function descartarErro(vagaId: unknown, tipo: unknown): void {
  if (typeof vagaId !== 'string' || !ehTipoGeracao(tipo)) return
  const k = chave(tipo, vagaId)
  if (geracoes.get(k)?.status === 'erro') {
    geracoes.delete(k)
    avisarGeracoes()
  }
}

/** Gerações em andamento ou que falharam (para a tela que abre depois de começarem) */
export function listarGeracoes(): Geracao[] {
  return [...geracoes.values()]
}

/** Encerra as gerações em andamento (ao fechar o app) */
export function encerrarGeracoes(): void {
  for (const controle of controles.values()) controle.abort()
}
