// Palavras-chave de cada vaga (tabela job_keywords, ver banco.ts). O Claude Code as extrai da
// vaga na primeira adaptação (ver adaptacoes.ts); daí em diante elas são reusadas.
//
// A cobertura é calculada aqui, de forma determinística: o texto e cada termo são normalizados
// (sem acentos, minúsculas, pontuação como espaço) e cada termo é procurado com as variações
// que o Claude Code indicou e os sinônimos conhecidos abaixo (ex.: JS/JavaScript). Nunca se
// confia no que o Claude Code diz ter usado.

import type {
  Cobertura,
  EstadoPalavraChave,
  PalavraChave,
  TipoPalavraChave
} from '../shared/adaptacoes'
import { banco } from './banco'

interface LinhaPalavra {
  term: string
  aliases: string
  kind: 'technology' | 'skill' | 'role'
  required: number
}

// Valores do app (português) ↔ valores do banco (inglês)
const TIPO = { tecnologia: 'technology', competencia: 'skill', cargo: 'role' } as const
const TIPO_APP = { technology: 'tecnologia', skill: 'competencia', role: 'cargo' } as const

const MAXIMO = 30

// Grafias equivalentes comuns em vagas de tecnologia
const SINONIMOS: string[][] = [
  ['javascript', 'js', 'ecmascript'],
  ['typescript', 'ts'],
  ['node.js', 'nodejs', 'node'],
  ['react', 'react.js', 'reactjs'],
  ['vue', 'vue.js', 'vuejs'],
  ['next.js', 'nextjs'],
  ['nuxt', 'nuxt.js', 'nuxtjs'],
  ['postgresql', 'postgres'],
  ['mongodb', 'mongo'],
  ['kubernetes', 'k8s'],
  ['aws', 'amazon web services'],
  ['gcp', 'google cloud', 'google cloud platform'],
  ['ci/cd', 'cicd', 'integração contínua', 'continuous integration'],
  ['.net', 'dotnet'],
  ['c#', 'csharp'],
  ['golang', 'go lang'],
  ['restful', 'api rest', 'apis rest', 'rest api', 'rest apis'],
  ['sql server', 'mssql'],
  ['testes unitários', 'teste unitário', 'unit tests', 'unit testing'],
  ['testes de integração', 'teste de integração', 'integration tests', 'integration testing'],
  ['testes automatizados', 'teste automatizado', 'automated tests', 'automated testing'],
  ['code review', 'code reviews', 'revisão de código'],
  ['e-commerce', 'ecommerce']
].map((grupo) => grupo.map((forma) => normalizar(forma).trim()))

/**
 * Sem acentos, minúsculas, com pontuação (inclusive "-" e "/") virando espaço. Ficam só os
 * sinais que fazem parte de nomes: C#, C++, .NET, Node.js. Com um espaço em cada ponta, para
 * procurar termos inteiros com " termo ".
 */
export function normalizar(texto: string): string {
  const limpo = texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/(^|\s)#+(?=\s)/g, ' ') // títulos do Markdown
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .replace(/\.+(?=\s|$)/g, ' ') // ponto final
    .replace(/(^|\s)\.+(?![a-z0-9])/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return ` ${limpo} `
}

/** Todas as formas aceitas de um termo: ele, as variações e os sinônimos conhecidos */
function formas(palavra: PalavraChave): string[] {
  const base = [palavra.termo, ...palavra.variacoes].map((forma) => normalizar(forma).trim())
  const todas = new Set(base.filter(Boolean))
  for (const grupo of SINONIMOS) {
    if (grupo.some((sinonimo) => todas.has(sinonimo))) grupo.forEach((s) => todas.add(s))
  }
  return [...todas]
}

/** O termo aparece no texto (já normalizado)? */
function aparece(palavra: PalavraChave, normalizado: string): boolean {
  const compacto = normalizado.replace(/\s/g, '')
  return formas(palavra).some(
    (forma) =>
      normalizado.includes(` ${forma} `) ||
      // "ecommerce" x "e commerce": compara sem espaços só termos longos (evita falsos acertos)
      (forma.replace(/\s/g, '').length >= 6 && compacto.includes(forma.replace(/\s/g, '')))
  )
}

/**
 * Cobertura das palavras-chave em `texto`. `fonte` é o texto de onde ele saiu (o currículo
 * original, no currículo adaptado; o currículo adaptado, na carta): o que não está no texto
 * mas está na fonte poderia ser usado; o que não está em nenhum é lacuna.
 */
export function calcularCobertura(
  palavras: PalavraChave[],
  texto: string,
  fonte: string
): Cobertura {
  const noTexto = normalizar(texto)
  const naFonte = normalizar(fonte)
  const itens = palavras.map((palavra) => {
    const estado: EstadoPalavraChave = aparece(palavra, noTexto)
      ? 'usada'
      : aparece(palavra, naFonte)
        ? 'na-fonte'
        : 'lacuna'
    return { ...palavra, estado }
  })
  const peso = (palavra: PalavraChave): number => (palavra.obrigatoria ? 2 : 1)
  const pesoTotal = itens.reduce((soma, item) => soma + peso(item), 0)
  const pesoUsado = itens
    .filter((item) => item.estado === 'usada')
    .reduce((soma, item) => soma + peso(item), 0)
  const usadas = itens.filter((item) => item.estado === 'usada').length
  return {
    itens,
    percentual: pesoTotal ? Math.round((pesoUsado / pesoTotal) * 100) : 0,
    usadas,
    total: itens.length,
    possiveis: usadas + itens.filter((item) => item.estado === 'na-fonte').length
  }
}

// ---------------------------------------------------------------------------------------
// Banco

export function listarPalavras(vagaId: string): PalavraChave[] {
  const linhas = banco()
    .prepare('SELECT term, aliases, kind, required FROM job_keywords WHERE job_id = ? ORDER BY position')
    .all(vagaId) as unknown as LinhaPalavra[]
  return linhas.map((linha) => {
    let variacoes: string[] = []
    try {
      const dados = JSON.parse(linha.aliases)
      if (Array.isArray(dados)) variacoes = dados.filter((item) => typeof item === 'string')
    } catch {
      // lista inválida: fica sem variações
    }
    return {
      termo: linha.term,
      variacoes,
      tipo: TIPO_APP[linha.kind],
      obrigatoria: linha.required === 1
    }
  })
}

const ehTipo = (valor: unknown): valor is TipoPalavraChave =>
  typeof valor === 'string' && valor in TIPO

/** Valida a lista que veio do Claude Code: sem repetidas, com tipo válido, no máximo 30 */
export function lerPalavras(dados: unknown): PalavraChave[] {
  if (!Array.isArray(dados)) return []
  const vistas = new Set<string>()
  const palavras: PalavraChave[] = []
  for (const item of dados) {
    if (typeof item !== 'object' || item === null) continue
    const d = item as Record<string, unknown>
    const termo = typeof d.termo === 'string' ? d.termo.trim().replace(/\s+/g, ' ') : ''
    const chave = normalizar(termo).trim()
    if (!termo || termo.length > 60 || !chave || vistas.has(chave)) continue
    vistas.add(chave)
    palavras.push({
      termo,
      variacoes: Array.isArray(d.variacoes)
        ? d.variacoes
            .filter((v): v is string => typeof v === 'string' && !!v.trim() && v.length <= 60)
            .map((v) => v.trim())
            .slice(0, 6)
        : [],
      tipo: ehTipo(d.tipo) ? d.tipo : 'competencia',
      obrigatoria: d.obrigatoria === true
    })
    if (palavras.length >= MAXIMO) break
  }
  return palavras
}

/** Grava as palavras-chave da vaga (só se ela ainda não tiver) */
export function salvarPalavras(vagaId: string, palavras: PalavraChave[]): void {
  if (palavras.length === 0 || listarPalavras(vagaId).length > 0) return
  const db = banco()
  const inserir = db.prepare(
    `INSERT INTO job_keywords (job_id, term, aliases, kind, required, position)
     VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (job_id, term) DO NOTHING`
  )
  db.exec('BEGIN')
  try {
    palavras.forEach((palavra, i) =>
      inserir.run(
        vagaId,
        palavra.termo,
        JSON.stringify(palavra.variacoes),
        TIPO[palavra.tipo],
        palavra.obrigatoria ? 1 : 0,
        i
      )
    )
    db.exec('COMMIT')
  } catch (erro) {
    db.exec('ROLLBACK')
    throw erro
  }
}

/** Esquema JSON da lista de palavras-chave pedida ao Claude Code */
export const ESQUEMA_PALAVRAS = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      termo: { type: 'string' },
      variacoes: { type: 'array', items: { type: 'string' } },
      tipo: { type: 'string', enum: ['tecnologia', 'competencia', 'cargo'] },
      obrigatoria: { type: 'boolean' }
    },
    required: ['termo', 'variacoes', 'tipo', 'obrigatoria'],
    additionalProperties: false
  }
}

/** Lista das palavras-chave para o prompt: "- PHP (requisito; também: PHP 7)" */
export function palavrasNoPrompt(palavras: PalavraChave[]): string {
  return palavras
    .map(
      (palavra) =>
        `- ${palavra.termo} (${palavra.obrigatoria ? 'requisito' : 'diferencial'}${
          palavra.variacoes.length ? `; também escrito: ${palavra.variacoes.join(', ')}` : ''
        })`
    )
    .join('\n')
}
