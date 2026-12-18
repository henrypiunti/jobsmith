// Conferência do PDF do currículo, como um ATS (sistema de recrutamento) faria: o app relê o
// texto do próprio PDF exportado e confere se o nome, os contatos, as seções, as datas e as
// palavras-chave da vaga podem ser lidos, na ordem certa.

import type { ConferenciaPdf, PalavraChave } from '../shared/adaptacoes'
import { nomeNoMarkdown } from './markdown'
import { calcularCobertura, normalizar } from './palavras-chave'
import { textoDoPdf } from './pdf-texto'

// Títulos de seção que os ATS reconhecem (já normalizados), em português, inglês e espanhol
const SECOES_PADRAO = [
  'resumo', 'resumo profissional', 'perfil', 'perfil profissional', 'objetivo',
  'experiencia', 'experiencia profissional', 'formacao', 'formacao academica', 'educacao',
  'habilidades', 'competencias', 'competencias tecnicas', 'conhecimentos', 'skills', 'idiomas',
  'certificacoes', 'cursos', 'projetos', 'voluntariado', 'premios',
  'summary', 'professional summary', 'profile', 'objective', 'experience',
  'work experience', 'professional experience', 'education', 'technical skills',
  'languages', 'certifications', 'courses', 'projects', 'volunteering', 'awards',
  'resumen', 'formacion', 'educacion', 'certificaciones'
]
const EXPERIENCIA = ['experiencia', 'experiencia profissional', 'experience', 'work experience', 'professional experience']
const FORMACAO = ['formacao', 'formacao academica', 'educacao', 'education', 'formacion', 'educacion']

const MESES = '(jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec|ene|dic)[a-z]*\\.?'
const FORMATOS_DATA: [string, RegExp][] = [
  ['MM/AAAA', /\b(0?[1-9]|1[0-2])\/(19|20)\d{2}\b/i],
  ['mês/AAAA', new RegExp(`\\b${MESES}\\/(19|20)\\d{2}\\b`, 'i')],
  ['mês AAAA', new RegExp(`\\b${MESES}\\s+(de\\s+)?(19|20)\\d{2}\\b`, 'i')]
]

export function conferirPdf(
  pdf: Buffer,
  markdown: string,
  palavras: PalavraChave[]
): ConferenciaPdf {
  const { texto, paginas } = textoDoPdf(pdf)
  const lido = normalizar(texto)
  const avisos: string[] = []

  if (texto.replace(/\s/g, '').length < 100) {
    return {
      ok: false,
      paginas,
      secoes: [],
      palavrasLidas: 0,
      palavrasTotal: palavras.length,
      avisos: ['Não foi possível ler o texto do PDF. Um ATS também não conseguiria.']
    }
  }

  if (paginas > 1) avisos.push(`O PDF ficou com ${paginas} páginas. O ideal é uma.`)

  const nome = nomeNoMarkdown(markdown)
  if (nome) {
    const primeiraLinha = normalizar(texto.split('\n')[0] ?? '')
    if (!primeiraLinha.includes(normalizar(nome))) {
      avisos.push('O nome não é a primeira coisa lida no PDF.')
    }
  }
  const email = /[\w.+-]+@[\w-]+\.[\w.]+/.exec(markdown)?.[0]
  if (email && !texto.toLowerCase().includes(email.toLowerCase())) {
    avisos.push(`O e-mail (${email}) não foi lido no PDF.`)
  }

  // Seções: os títulos "## " do texto, lidos no PDF e na mesma ordem
  const titulos = [...markdown.matchAll(/^##\s+(.+?)\s*#*\s*$/gm)].map((m) =>
    m[1].replace(/[*_`]/g, '').trim()
  )
  const secoes: string[] = []
  let posicao = -1
  for (const titulo of titulos) {
    const chave = normalizar(titulo).trim()
    const onde = lido.indexOf(` ${chave} `, posicao + 1)
    if (onde === -1) {
      avisos.push(`A seção "${titulo}" não foi lida no PDF.`)
      continue
    }
    if (onde < posicao) avisos.push(`A seção "${titulo}" foi lida fora de ordem.`)
    posicao = onde
    secoes.push(titulo)
    if (!SECOES_PADRAO.includes(chave)) {
      avisos.push(`"${titulo}" não é um título de seção comum. O ATS pode não reconhecer.`)
    }
  }
  const chaves = titulos.map((titulo) => normalizar(titulo).trim())
  if (!chaves.some((c) => EXPERIENCIA.includes(c))) avisos.push('Falta uma seção de experiência.')
  if (!chaves.some((c) => FORMACAO.includes(c))) avisos.push('Falta uma seção de formação.')

  // Datas: um formato só nos períodos ("06/2026 – atual"). Só contam as datas que abrem ou
  // fecham um período; anos sozinhos e datas soltas no texto (ex.: "conclusão em dez/2026")
  // não contam.
  const periodos = texto.match(/[^\s–—-]+(?:\s+(?:de\s+)?\d{4})?\s*[–—-]\s*[^\s·|,]+(?:\s+\d{4})?/g) ?? []
  const usados = FORMATOS_DATA.filter(([, padrao]) => periodos.some((p) => padrao.test(p))).map(
    ([nome]) => nome
  )
  if (usados.length > 1) {
    avisos.push(`As datas estão em formatos diferentes (${usados.join(' e ')}). Use um formato só.`)
  }

  // Palavras-chave: as usadas no texto precisam ser lidas no PDF também
  const noTexto = calcularCobertura(palavras, markdown, '')
  const noPdf = calcularCobertura(palavras, texto, '')
  const perdidas = noTexto.itens
    .filter((item, i) => item.estado === 'usada' && noPdf.itens[i].estado !== 'usada')
    .map((item) => item.termo)
  if (perdidas.length) {
    avisos.push(`Palavras-chave que estão no texto, mas não foram lidas no PDF: ${perdidas.join(', ')}.`)
  }

  return {
    ok: avisos.length === 0,
    paginas,
    secoes,
    palavrasLidas: noPdf.usadas,
    palavrasTotal: palavras.length,
    avisos
  }
}
