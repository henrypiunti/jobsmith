// Leitura do texto de um PDF gerado pelo próprio app (Chromium), sem dependências: abre os
// objetos, descomprime os fluxos, lê os mapas ToUnicode das fontes e percorre os operadores de
// texto das páginas, na ordem em que aparecem (a mesma ordem que um ATS usa para ler).
// Não é um leitor de PDF genérico: cobre o que o Chromium escreve.

import { inflateSync } from 'node:zlib'

interface Objeto {
  dicionario: string
  fluxo: Buffer | null
}

function lerObjetos(pdf: Buffer): Map<number, Objeto> {
  const texto = pdf.toString('latin1')
  const objetos = new Map<number, Objeto>()
  const padrao = /(\d+)\s+0\s+obj\b([\s\S]*?)\bendobj/g
  for (let m = padrao.exec(texto); m; m = padrao.exec(texto)) {
    const corpo = m[2]
    const inicio = corpo.search(/\bstream\r?\n/)
    if (inicio === -1) {
      objetos.set(Number(m[1]), { dicionario: corpo, fluxo: null })
      continue
    }
    const dicionario = corpo.slice(0, inicio)
    const dados = corpo.slice(corpo.indexOf('\n', inicio) + 1, corpo.lastIndexOf('endstream'))
    let fluxo = Buffer.from(dados.replace(/\r?\n$/, ''), 'latin1')
    if (/\/FlateDecode/.test(dicionario)) {
      try {
        fluxo = inflateSync(fluxo)
      } catch {
        continue
      }
    }
    objetos.set(Number(m[1]), { dicionario, fluxo })
  }
  return objetos
}

const referencia = (dicionario: string, chave: string): number | null => {
  const m = new RegExp(`/${chave}\\s+(\\d+)\\s+0\\s+R`).exec(dicionario)
  return m ? Number(m[1]) : null
}

/** Mapa ToUnicode: código (hex) → texto, e o tamanho dos códigos em bytes */
interface MapaFonte {
  bytes: number
  codigos: Map<number, string>
}

function hexParaTexto(hex: string): string {
  let texto = ''
  for (let i = 0; i + 4 <= hex.length; i += 4) texto += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16))
  return texto
}

function lerToUnicode(cmap: string): MapaFonte {
  const codigos = new Map<number, string>()
  const faixa = /<([0-9a-fA-F]+)>\s*<[0-9a-fA-F]+>/.exec(
    /begincodespacerange([\s\S]*?)endcodespacerange/.exec(cmap)?.[1] ?? ''
  )
  const bytes = faixa ? faixa[1].length / 2 : 2
  for (const bloco of cmap.match(/beginbfchar[\s\S]*?endbfchar/g) ?? []) {
    for (const m of bloco.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      codigos.set(parseInt(m[1], 16), hexParaTexto(m[2]))
    }
  }
  for (const bloco of cmap.match(/beginbfrange[\s\S]*?endbfrange/g) ?? []) {
    for (const m of bloco.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]+>|\[[^\]]*\])/g)) {
      const inicio = parseInt(m[1], 16)
      const fim = parseInt(m[2], 16)
      if (m[3].startsWith('[')) {
        const destinos = [...m[3].matchAll(/<([0-9a-fA-F]+)>/g)].map((d) => hexParaTexto(d[1]))
        destinos.forEach((destino, i) => codigos.set(inicio + i, destino))
      } else {
        const base = parseInt(m[3].slice(1, -1), 16)
        for (let c = inicio; c <= fim; c++) codigos.set(c, String.fromCharCode(base + c - inicio))
      }
    }
  }
  return { bytes, codigos }
}

function decodificar(hex: string, fonte: MapaFonte | undefined): string {
  if (!fonte) return ''
  const passo = fonte.bytes * 2
  let texto = ''
  for (let i = 0; i + passo <= hex.length; i += passo) {
    texto += fonte.codigos.get(parseInt(hex.slice(i, i + passo), 16)) ?? ''
  }
  return texto
}

/** Texto de uma string literal do PDF "(...)" com códigos de 1 byte */
function literalParaHex(literal: string): string {
  const semEscape = literal.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_m, c: string) =>
    /^[0-7]+$/.test(c)
      ? String.fromCharCode(parseInt(c, 8))
      : ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' } as Record<string, string>)[c] ?? c
  )
  return [...semEscape].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
}

/** Texto das páginas, com uma quebra de linha quando o texto muda de linha */
export function textoDoPdf(pdf: Buffer): { texto: string; paginas: number } {
  const objetos = lerObjetos(pdf)
  const fontes = new Map<number, MapaFonte>()
  const mapaDaFonte = (numero: number): MapaFonte | undefined => {
    if (fontes.has(numero)) return fontes.get(numero)
    const fonte = objetos.get(numero)
    const toUnicode = fonte ? referencia(fonte.dicionario, 'ToUnicode') : null
    const cmap = toUnicode ? objetos.get(toUnicode)?.fluxo : null
    const mapa = cmap ? lerToUnicode(cmap.toString('latin1')) : undefined
    if (mapa) fontes.set(numero, mapa)
    return mapa
  }

  const paginas = [...objetos.values()].filter((o) => /\/Type\s*\/Page\b(?!s)/.test(o.dicionario))
  let saida = ''
  for (const pagina of paginas) {
    // Fontes da página: /Font << /F4 5 0 R ... >> (direto ou num objeto de recursos)
    let recursos = pagina.dicionario
    const refRecursos = referencia(recursos, 'Resources')
    if (refRecursos) recursos = objetos.get(refRecursos)?.dicionario ?? recursos
    let dicFontes = /\/Font\s*<<([\s\S]*?)>>/.exec(recursos)?.[1] ?? ''
    const refFontes = referencia(recursos, 'Font')
    if (refFontes) dicFontes = objetos.get(refFontes)?.dicionario ?? ''
    const nomes = new Map<string, number>()
    for (const m of dicFontes.matchAll(/\/([\w.+-]+)\s+(\d+)\s+0\s+R/g)) nomes.set(m[1], Number(m[2]))

    const conteudos = /\/Contents\s*\[([^\]]*)\]/.exec(pagina.dicionario)
    const refs = conteudos
      ? [...conteudos[1].matchAll(/(\d+)\s+0\s+R/g)].map((m) => Number(m[1]))
      : [referencia(pagina.dicionario, 'Contents')].filter((n): n is number => n !== null)
    const fluxo = refs.map((n) => objetos.get(n)?.fluxo?.toString('latin1') ?? '').join('\n')

    let fonte: MapaFonte | undefined
    let ultimoY: number | null = null
    const tokens = /\/([\w.+-]+)\s+[-\d.]+\s+Tf|([-\d.]+\s+){5}([-\d.]+)\s+Tm|([-\d.]+)\s+([-\d.]+)\s+T[dD]|<([0-9a-fA-F]*)>\s*Tj|\[((?:[^\]\\]|\\.)*)\]\s*TJ|\(((?:[^)\\]|\\.)*)\)\s*Tj|T\*/g
    for (let m = tokens.exec(fluxo); m; m = tokens.exec(fluxo)) {
      if (m[1] !== undefined) {
        const numero = nomes.get(m[1])
        fonte = numero !== undefined ? mapaDaFonte(numero) : undefined
      } else if (m[3] !== undefined || m[5] !== undefined || m[0] === 'T*') {
        // Nova posição: muda de linha quando o y muda. Na mesma linha não acrescenta nada:
        // o Chromium posiciona cada letra e escreve os espaços como caracteres.
        const y: number | null =
          m[3] !== undefined
            ? Number(m[3])
            : m[5] !== undefined
              ? (ultimoY ?? 0) + Number(m[5])
              : null
        if (y === null || (ultimoY !== null && Math.abs(y - ultimoY) > 0.5)) saida += '\n'
        if (y !== null) ultimoY = y
      } else if (m[6] !== undefined) {
        saida += decodificar(m[6], fonte)
      } else if (m[7] !== undefined) {
        for (const parte of m[7].matchAll(/<([0-9a-fA-F]*)>|\(((?:[^)\\]|\\.)*)\)|(-?[\d.]+)/g)) {
          if (parte[1] !== undefined) saida += decodificar(parte[1], fonte)
          else if (parte[2] !== undefined) saida += decodificar(literalParaHex(parte[2]), fonte)
          else if (Number(parte[3]) < -250) saida += ' ' // afastamento grande = espaço
        }
      } else if (m[8] !== undefined) {
        saida += decodificar(literalParaHex(m[8]), fonte)
      }
    }
    saida += '\n\f'
  }
  return {
    texto: saida.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim(),
    paginas: paginas.length
  }
}
