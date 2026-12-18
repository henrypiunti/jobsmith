// Modelo de página do currículo adaptado e da carta de apresentação (HTML), e exportação em
// PDF A4. O mesmo HTML serve para a prévia na tela de revisão e para o PDF. É um documento à
// parte do app, sempre em papel branco: as cores dele não seguem o tema (claro/escuro).
//
// Pensado para ATS (sistemas de recrutamento que leem o PDF): uma coluna, sem ícones nem
// imagens, nada em cabeçalho ou rodapé de página, e fonte do sistema (Arial ou equivalente).
// Fontes do sistema entram no PDF como TrueType com mapa de caracteres, que os ATS leem bem;
// fontes variáveis (como a IBM Plex do app) entrariam como Type 3, que alguns ATS não leem.
// Ligaduras (fi, fl) ficam desligadas para o texto extraído sair letra por letra.

import { BrowserWindow } from 'electron'
import { markdownParaHtml } from './markdown'

export type TipoDocumento = 'curriculo' | 'carta'

// Sóbrio: preto e cinzas, hierarquia por tamanho e peso, divisórias finas
const ESTILO = `
  @page { size: A4; margin: 15mm 17mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    font-family: Arial, 'Liberation Sans', Helvetica, sans-serif;
    font-variant-ligatures: none;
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

// Carta: texto corrido, um pouco maior e mais espaçado
const ESTILO_CARTA = `
  body.carta { font-size: 10.5pt; line-height: 1.55; }
  body.carta h1 { font-size: 16pt; }
  body.carta h1 + p { margin-bottom: 14pt; }
  body.carta p { margin-top: 9pt; }
`

/** Documento HTML completo do currículo ou da carta, a partir do Markdown */
export function htmlDoDocumento(markdown: string, idioma: string, tipo: TipoDocumento): string {
  const lang = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(idioma) ? idioma : 'pt-BR'
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<style>${ESTILO}${ESTILO_CARTA}</style>
</head>
<body class="${tipo}">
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
    // Espera as fontes carregarem antes de medir e imprimir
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
