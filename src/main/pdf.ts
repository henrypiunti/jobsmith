// Modelo de página do currículo adaptado (HTML) e exportação em PDF A4.
// O mesmo HTML serve para a prévia na tela de revisão e para o PDF. É um documento à parte
// do app, sempre em papel branco: as cores dele não seguem o tema (claro/escuro).
// As fontes (IBM Plex Sans) vão embutidas no HTML, para o PDF sair igual em qualquer máquina.
// Os imports ?asset usam caminho relativo: assim o build copia os arquivos para out/main.

import { readFileSync } from 'node:fs'
import { BrowserWindow } from 'electron'
import plexLatin from '../../node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2?asset'
import plexLatinExt from '../../node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-ext-wght-normal.woff2?asset'
import plexItalico from '../../node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-italic.woff2?asset'
import { markdownParaHtml } from './markdown'

let fontesEmCache: string | undefined

function fontes(): string {
  if (fontesEmCache) return fontesEmCache
  const fonte = (arquivo: string, estilo: string, faixa: string): string =>
    `@font-face {
      font-family: 'IBM Plex Sans';
      font-style: ${estilo};
      font-weight: 100 700;
      src: url(data:font/woff2;base64,${readFileSync(arquivo).toString('base64')}) format('woff2');
      unicode-range: ${faixa};
    }`
  const latin =
    'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
  const latinExt =
    'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'
  fontesEmCache = [
    fonte(plexLatin, 'normal', latin),
    fonte(plexLatinExt, 'normal', latinExt),
    fonte(plexItalico, 'italic', latin)
  ].join('\n')
  return fontesEmCache
}

// Sóbrio: preto e cinzas, hierarquia por tamanho e peso, divisórias finas
const ESTILO = `
  @page { size: A4; margin: 15mm 17mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    font-family: 'IBM Plex Sans', 'Helvetica Neue', Arial, sans-serif;
    font-size: 9.75pt;
    line-height: 1.45;
    color: #1d1d1d;
    background: #ffffff;
    font-kerning: normal;
  }
  h1, h2, h3, h4 { margin: 0; font-weight: 600; line-height: 1.25; break-after: avoid; }
  h1 { font-size: 19pt; letter-spacing: -0.01em; }
  h1 + p { margin-top: 3pt; color: #555555; font-size: 9pt; }
  h2 {
    margin-top: 14pt;
    padding-bottom: 3pt;
    border-bottom: 0.6pt solid #c9c9c9;
    font-size: 8.5pt;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #333333;
  }
  h3 { margin-top: 9pt; font-size: 10pt; }
  h4 { margin-top: 7pt; font-size: 9.75pt; }
  p { margin: 5pt 0 0; }
  h2 + p, h2 + ul, h2 + ol { margin-top: 6pt; }
  p.meta { margin-top: 1pt; color: #666666; font-size: 8.75pt; }
  p.meta em { font-style: normal; }
  ul, ol { margin: 4pt 0 0; padding-left: 13pt; }
  /* Listas curtas (idiomas, um cargo) não se partem entre duas páginas */
  ul, ol { break-inside: avoid; }
  li { margin-top: 2pt; break-inside: avoid; }
  li::marker { color: #888888; }
  ul ul, ol ul { margin-top: 2pt; }
  strong { font-weight: 600; }
  a { color: inherit; text-decoration: none; }
  code { font-family: inherit; }
  hr { margin: 10pt 0 0; border: 0; border-top: 0.6pt solid #c9c9c9; }
  /* Na tela (prévia), a folha aparece sobre um fundo cinza */
  @media screen {
    html { background: #e8e6e3; }
    body { max-width: 210mm; min-height: 297mm; margin: 16px auto; padding: 15mm 17mm; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12); }
  }
`

/** Documento HTML completo do currículo, a partir do Markdown */
export function htmlDoCurriculo(markdown: string, idioma: string): string {
  const lang = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(idioma) ? idioma : 'pt-BR'
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<style>${fontes()}${ESTILO}</style>
</head>
<body>
<main>
${markdownParaHtml(markdown)}
</main>
</body>
</html>`
}

// Área útil da página A4 (297mm menos as margens de 15mm), em px CSS (96 por polegada)
const ALTURA_UTIL = ((297 - 2 * 15) / 25.4) * 96
// Até quanto o conteúdo pode ser reduzido para caber em uma página (abaixo disso, fica
// pequeno demais para ler e o PDF sai com mais de uma página)
const REDUCAO_MAXIMA = 0.87

/**
 * Renderiza o HTML numa janela oculta e devolve o PDF (A4). Se o currículo passa um pouco de
 * uma página, reduz a escala só o necessário para caber nela.
 */
export async function gerarPdf(html: string): Promise<Buffer> {
  const win = new BrowserWindow({
    show: false,
    width: 1000,
    height: 800,
    webPreferences: { sandbox: true, contextIsolation: true }
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())
  try {
    await win.loadURL(`data:text/html;charset=utf-8;base64,${Buffer.from(html).toString('base64')}`)
    // Espera as fontes embutidas carregarem antes de medir e imprimir
    // Mede com a largura útil da página (210mm menos as margens de 17mm), sem depender do
    // tamanho da janela oculta
    const altura = (await win.webContents.executeJavaScript(`document.fonts.ready.then(() => {
      const main = document.querySelector('main')
      main.style.width = '${210 - 2 * 17}mm'
      const altura = main.getBoundingClientRect().height
      main.style.width = ''
      return altura
    })`)) as number
    const reducao = ALTURA_UTIL / altura
    const escala =
      reducao < 1 && reducao >= REDUCAO_MAXIMA ? Math.floor(reducao * 100 - 1) / 100 : 1
    return await win.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      scale: escala
    })
  } finally {
    win.destroy()
  }
}
