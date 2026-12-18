// Conversão do Markdown simples dos currículos adaptados para HTML (usada na prévia e no PDF).
// Cobre só o que o prompt pede ao Claude Code: títulos, parágrafos, listas (com um nível de
// recuo), linha divisória, negrito, itálico, código e links. Todo o texto é escapado: nenhum
// HTML do Markdown passa para a página.

function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Negrito, itálico, código e links dentro de uma linha (o texto já vem escapado) */
function inline(texto: string): string {
  const codigos: string[] = []
  return (
    escapar(texto)
      // Código primeiro, guardado à parte para não receber negrito/itálico
      .replace(/`([^`]+)`/g, (_m, codigo: string) => {
        codigos.push(`<code>${codigo}</code>`)
        return `\u0000${codigos.length - 1}\u0000`
      })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, rotulo: string, url: string) =>
        /^(https?:|mailto:)/i.test(url) ? `<a href="${url}">${rotulo}</a>` : rotulo
      )
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*(?!\s)(.+?)(?<!\s)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/(^|[^_\w])_(?!\s)(.+?)(?<!\s)_(?!\w)/g, '$1<em>$2</em>')
      .replace(/\u0000(\d+)\u0000/g, (_m, i: string) => codigos[Number(i)])
  )
}

/** Parágrafo só em itálico (ex.: "*2020 – 2023 · São Paulo*"): linha de datas e local */
function ehMeta(linhas: string[]): boolean {
  const texto = linhas.join(' ').trim()
  return /^(\*[^*].*[^*]\*|_[^_].*[^_]_)$/.test(texto)
}

interface Item {
  nivel: number
  ordenada: boolean
  texto: string
}

function listaHtml(itens: Item[]): string {
  let html = ''
  const abertas: { nivel: number; tag: string }[] = []
  for (const item of itens) {
    const tag = item.ordenada ? 'ol' : 'ul'
    while (abertas.length && abertas[abertas.length - 1].nivel > item.nivel) {
      html += `</li></${abertas.pop()!.tag}>`
    }
    const atual = abertas[abertas.length - 1]
    if (!atual || atual.nivel < item.nivel) {
      html += `<${tag}><li>`
      abertas.push({ nivel: item.nivel, tag })
    } else {
      html += '</li><li>'
    }
    html += inline(item.texto)
  }
  while (abertas.length) html += `</li></${abertas.pop()!.tag}>`
  return html
}

export function markdownParaHtml(markdown: string): string {
  const linhas = markdown.replace(/\r\n?/g, '\n').split('\n')
  const blocos: string[] = []
  let paragrafo: string[] = []
  let lista: Item[] = []

  const fecharParagrafo = (): void => {
    if (!paragrafo.length) return
    const classe = ehMeta(paragrafo) ? ' class="meta"' : ''
    // Linha que termina com dois espaços ou "\" quebra a linha; as outras se juntam
    const html = paragrafo
      .map((linha, i) => {
        const quebra = i < paragrafo.length - 1 && /( {2,}|\\)$/.test(linha)
        return inline(linha.replace(/( {2,}|\\)$/, '').trim()) + (quebra ? '<br>' : '')
      })
      .join(' ')
    blocos.push(`<p${classe}>${html}</p>`)
    paragrafo = []
  }
  const fecharLista = (): void => {
    if (!lista.length) return
    blocos.push(listaHtml(lista))
    lista = []
  }

  for (const linha of linhas) {
    const titulo = /^(#{1,4})\s+(.*?)\s*#*\s*$/.exec(linha)
    const item = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(linha)

    if (!linha.trim()) {
      fecharParagrafo()
      fecharLista()
    } else if (titulo) {
      fecharParagrafo()
      fecharLista()
      const nivel = titulo[1].length
      blocos.push(`<h${nivel}>${inline(titulo[2])}</h${nivel}>`)
    } else if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(linha)) {
      fecharParagrafo()
      fecharLista()
      blocos.push('<hr>')
    } else if (item) {
      fecharParagrafo()
      lista.push({
        nivel: item[1].replace(/\t/g, '  ').length >= 2 ? 1 : 0,
        ordenada: /\d/.test(item[2]),
        texto: item[3]
      })
    } else if (lista.length && /^\s+\S/.test(linha)) {
      // Continuação do último item da lista
      lista[lista.length - 1].texto += ' ' + linha.trim()
    } else {
      fecharLista()
      paragrafo.push(linha)
    }
  }
  fecharParagrafo()
  fecharLista()
  return blocos.join('\n')
}

/** Nome da pessoa: o texto do primeiro título "# ..." (sem formatação), ou null */
export function nomeNoMarkdown(markdown: string): string | null {
  const titulo = /^#\s+(.+?)\s*#*\s*$/m.exec(markdown)
  return titulo ? titulo[1].replace(/[*_`]/g, '').trim() || null : null
}

/** Texto simples, sem as marcações do Markdown (para copiar e colar num formulário) */
export function markdownParaTexto(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((linha) =>
      linha
        .replace(/^#{1,6}\s+/, '')
        .replace(/^(\s*)[-*+]\s+/, '$1• ')
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1 ($2)')
        .replace(/\*\*(.+?)\*\*|__(.+?)__/g, '$1$2')
        .replace(/(^|[^*\w])\*(?!\s)(.+?)(?<!\s)\*(?!\*)/g, '$1$2')
        .replace(/(^|[^_\w])_(?!\s)(.+?)(?<!\s)_(?!\w)/g, '$1$2')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\s+$/, '')
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
