// Skills da pessoa, usadas para filtrar as vagas. Ficam no banco SQLite local, lido e
// gravado pelo processo principal (src/main/skills.ts).
// A extração lê o currículo padrão com o Claude Code e substitui as skills extraídas antes;
// as adicionadas à mão continuam. As funções devolvem a lista atualizada.

import type { ResultadoAdicionar, ResultadoExtracao, Skill } from '../../../shared/skills'

export type { OrigemSkill, ResultadoAdicionar, ResultadoExtracao, Skill } from '../../../shared/skills'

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

export function removerSkill(id: number): Promise<Skill[]> {
  return window.api.skills.remover(id)
}
