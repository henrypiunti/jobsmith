// Contas do Claude Code na máquina e a conta usada pelo app nas chamadas ao Claude Code.
// A escolha fica salva no processo principal (configuracoes.json, ver src/main/claude.ts).
// Sem escolha, vale a conta do ambiente em que o app foi aberto.

import type { ResultadoConta } from '../../../shared/claude'

export type { ContaClaude, EstadoContasClaude, ResultadoConta } from '../../../shared/claude'

export function listarContasClaude(): Promise<ResultadoConta> {
  return window.api.claude.contas()
}

/** Usa a conta da pasta indicada; null volta ao automático */
export function definirContaClaude(pasta: string | null): Promise<ResultadoConta> {
  return window.api.claude.definirConta(pasta)
}

/** Abre a janela do sistema para escolher a pasta; null se a pessoa cancelar */
export function escolherPastaClaude(): Promise<ResultadoConta | null> {
  return window.api.claude.escolherPasta()
}
