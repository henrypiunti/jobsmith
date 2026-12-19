// Tipos das skills da pessoa, compartilhados entre o processo principal (src/main/skills.ts),
// o preload e a tela (src/renderer/src/services/skills.ts). Só tipos.

/** extraida: veio do currículo pelo Claude Code · manual: adicionada pela pessoa */
export type OrigemSkill = 'extraida' | 'manual'

export interface Skill {
  id: number
  nome: string // como é exibida, ex.: "Vue.js"
  origem: OrigemSkill
  /**
   * Onde a pessoa usou a skill (texto livre curto, ex.: "Projeto X na Acme, 2024").
   * Só nas manuais; as extraídas já vêm do currículo e ficam com null.
   */
  ondeUsei: string | null
  criadaEm: string // ISO 8601
}

/**
 * Resultado da extração: a lista atualizada e quantas skills foram extraídas, ou o erro.
 * Cada extração substitui as skills extraídas antes; as adicionadas à mão continuam.
 */
export type ResultadoExtracao = { skills: Skill[]; extraidas: number } | { erro: string }

/** Resultado de adicionar uma skill à mão: a lista atualizada ou o erro */
export type ResultadoAdicionar = { skills: Skill[] } | { erro: string }

/** Resultado de definir ou limpar o "onde usei" de uma skill manual: a lista atualizada ou o erro */
export type ResultadoOndeUsei = { skills: Skill[] } | { erro: string }
