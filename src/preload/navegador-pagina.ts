// Preload das páginas abertas no navegador integrado (ver src/main/navegador.ts).
//
// Roda num mundo isolado: a página não enxerga nada daqui e nada é exposto a ela (sem
// contextBridge). A única função é avisar o app quando a pessoa termina de selecionar um
// texto, para preencher o campo escolhido no painel "Nova vaga" sem copiar e colar.

/// <reference lib="dom" />

import { ipcRenderer } from 'electron'

const LIMITE = 20_000

// Evita reenviar a mesma seleção (ex.: um clique sobre o texto já selecionado).
// Volta a valer quando a seleção é desfeita.
let ultimaEnviada = ''

function enviarSelecao(): void {
  const texto = window.getSelection()?.toString() ?? ''
  if (!texto.trim() || texto === ultimaEnviada) return
  ultimaEnviada = texto
  ipcRenderer.send('navegador-pagina:selecao', texto.slice(0, LIMITE))
}

// Seleção com o mouse (arrastar, duplo ou triplo clique): lida depois do mouseup, quando o
// navegador já atualizou a seleção
window.addEventListener('mouseup', () => setTimeout(enviarSelecao, 0), true)

// Seleção pelo teclado (Shift + setas): enviada ao soltar o Shift
window.addEventListener(
  'keyup',
  (event) => {
    if (event.key === 'Shift') enviarSelecao()
  },
  true
)

document.addEventListener('selectionchange', () => {
  if (!window.getSelection()?.toString()) ultimaEnviada = ''
})
