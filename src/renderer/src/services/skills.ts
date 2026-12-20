// Skills da pessoa, usadas na adaptação do currículo. Ficam no banco SQLite local, lido e
// gravado pelo processo principal (src/main/skills.ts).
// A extração lê o currículo padrão com o Claude Code e substitui as skills extraídas antes;
// as adicionadas à mão continuam. As funções devolvem a lista atualizada.

import type {
  ResultadoAdicionar,
  ResultadoExtracao,
  ResultadoOndeUsei,
  Skill
} from '../../../shared/skills'

export type {
  OrigemSkill,
  ResultadoAdicionar,
  ResultadoExtracao,
  ResultadoOndeUsei,
  Skill
} from '../../../shared/skills'

/** Tamanho máximo do "onde usei" (o mesmo validado em src/main/skills.ts) */
export const TAMANHO_ONDE_USEI = 200

export function listarSkills(): Promise<Skill[]> {
  return window.api.skills.listar()
}

/** Lê o currículo padrão com o Claude Code (pode levar até alguns minutos) */
export function extrairSkills(): Promise<ResultadoExtracao> {
  return window.api.skills.extrair()
}

export function adicionarSkill(nome: string): Promise<ResultadoAdicionar> {
  return window.api.skills.adicionar(nome)
}

/** Define onde a pessoa usou uma skill adicionada à mão; texto vazio limpa */
export function definirOndeUsei(id: number, texto: string): Promise<ResultadoOndeUsei> {
  return window.api.skills.ondeUsei(id, texto)
}

export function removerSkill(id: number): Promise<Skill[]> {
  return window.api.skills.remover(id)
}
