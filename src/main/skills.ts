// Skills da pessoa (tabela skills, ver banco.ts), usadas depois para filtrar as vagas.
// Podem ser extraídas do currículo padrão pelo Claude Code ou adicionadas à mão.
// Cada extração substitui as skills extraídas antes; as adicionadas à mão continuam.

import { extname } from 'node:path'
import { ipcMain } from 'electron'
import type { OrigemSkill, ResultadoAdicionar, ResultadoExtracao, Skill } from '../shared/skills'
import { banco } from './banco'
import { ErroClaude, executarClaude } from './claude'
import { listar as listarCurriculos, pasta as pastaCurriculos } from './curriculos'

interface LinhaSkill {
  id: number
  name: string
  source: 'extracted' | 'manual'
  created_at: string
}

// Valores do app (português) ↔ valores do banco (inglês)
const ORIGEM = { extraida: 'extracted', manual: 'manual' } as const
const ORIGEM_APP = { extracted: 'extraida', manual: 'manual' } as const

// Formatos que o Claude Code consegue ler (DOCX ele não lê)
const FORMATOS_LIDOS = ['pdf', 'md', 'txt']
const TAMANHO_MAXIMO = 60

const ESQUEMA = {
  type: 'object',
  properties: {
    skills: { type: 'array', items: { type: 'string' } }
  },
  required: ['skills'],
  additionalProperties: false
}

function promptExtracao(arquivo: string): string {
  return [
    `Leia o currículo no arquivo "${arquivo}", na pasta atual.`,
    '',
    'Extraia as skills técnicas e profissionais da pessoa: linguagens, frameworks,',
    'bibliotecas, bancos de dados, ferramentas, plataformas, metodologias e idiomas.',
    '',
    'Regras:',
    '- Use só o que está escrito no currículo. Não deduza nem invente skills.',
    '- Use o nome mais conhecido de cada skill, com a grafia oficial (ex.: "Vue.js", "PostgreSQL", "Node.js").',
    '- Cada skill uma única vez, sem versões (ex.: "PHP", e não "PHP 8").',
    '- Nomes curtos: sem descrições, níveis ou anos de experiência.',
    '- Não inclua cargos, empresas, cursos nem formação acadêmica.'
  ].join('\n')
}

/** Chave para comparar skills: ignora maiúsculas, acentos e espaços extras */
function chave(nome: string): string {
  return nome.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLowerCase()
}

function limparNome(nome: string): string {
  return nome.trim().replace(/\s+/g, ' ')
}

function paraSkill(linha: LinhaSkill): Skill {
  return {
    id: linha.id,
    nome: linha.name,
    origem: ORIGEM_APP[linha.source],
    criadaEm: linha.created_at
  }
}

function listar(): Skill[] {
  const linhas = banco()
    .prepare('SELECT id, name, source, created_at FROM skills ORDER BY name COLLATE NOCASE')
    .all() as unknown as LinhaSkill[]
  return linhas.map(paraSkill)
}

function inserir(nome: string, origem: OrigemSkill): boolean {
  const resultado = banco()
    .prepare(
      `INSERT INTO skills (name, key, source, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (key) DO NOTHING`
    )
    .run(nome, chave(nome), ORIGEM[origem], new Date().toISOString())
  return resultado.changes > 0
}

let extraindo = false

async function extrair(): Promise<ResultadoExtracao> {
  if (extraindo) return { erro: 'Já existe uma extração em andamento.' }
  extraindo = true
  try {
    const [padrao] = await listarCurriculos()
    if (!padrao) return { erro: 'Importe um currículo antes de extrair as skills.' }
    if (!FORMATOS_LIDOS.includes(extname(padrao.nome).slice(1).toLowerCase())) {
      return {
        erro: 'O Claude Code não lê arquivos DOCX. Use um currículo padrão em PDF, Markdown ou texto.'
      }
    }

    const resposta = (await executarClaude({
      prompt: promptExtracao(padrao.nome),
      pasta: pastaCurriculos(),
      ferramentas: ['Read'],
      esquema: ESQUEMA
    })) as { skills?: unknown }

    const nomes = Array.isArray(resposta.skills)
      ? resposta.skills
          .filter((item): item is string => typeof item === 'string')
          .map(limparNome)
          .filter((nome) => nome && nome.length <= TAMANHO_MAXIMO)
      : []
    if (nomes.length === 0) return { erro: 'Nenhuma skill encontrada no currículo.' }

    // Troca as extraídas antes pelas novas numa única transação. Uma skill que já foi
    // adicionada à mão continua como manual (o INSERT ignora a chave repetida).
    const db = banco()
    let extraidas = 0
    db.exec('BEGIN')
    try {
      db.prepare('DELETE FROM skills WHERE source = ?').run(ORIGEM.extraida)
      for (const nome of nomes) if (inserir(nome, 'extraida')) extraidas++
      db.exec('COMMIT')
    } catch (erro) {
      db.exec('ROLLBACK')
      throw erro
    }
    return { skills: listar(), extraidas }
  } catch (erro) {
    if (erro instanceof ErroClaude) return { erro: erro.message }
    console.error('[skills] falha na extração:', erro)
    return { erro: 'Não foi possível extrair as skills.' }
  } finally {
    extraindo = false
  }
}

function adicionar(nome: unknown): ResultadoAdicionar {
  if (typeof nome !== 'string') return { erro: 'Nome inválido.' }
  const limpo = limparNome(nome)
  if (!limpo) return { erro: 'Digite o nome da skill.' }
  if (limpo.length > TAMANHO_MAXIMO) return { erro: 'Nome muito longo.' }
  if (!inserir(limpo, 'manual')) return { erro: `"${limpo}" já está na lista.` }
  return { skills: listar() }
}

function remover(id: unknown): Skill[] {
  if (typeof id !== 'number' || !Number.isInteger(id)) throw new Error('Id inválido.')
  banco().prepare('DELETE FROM skills WHERE id = ?').run(id)
  return listar()
}

export function registrarIpcSkills(): void {
  ipcMain.handle('skills:listar', () => listar())
  ipcMain.handle('skills:extrair', () => extrair())
  ipcMain.handle('skills:adicionar', (_event, nome: unknown) => adicionar(nome))
  ipcMain.handle('skills:remover', (_event, id: unknown) => remover(id))
}
