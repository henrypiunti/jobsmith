// Exportação em PDF do currículo adaptado e da carta: nome sugerido, destino e PDFs exportados

import { BrowserWindow, dialog } from 'electron'
import type { Vaga } from '../shared/vagas'
import { nomeNoMarkdown } from './markdown'
import type { TipoDocumento } from './pdf'

/**
 * "Ana Souza - Acme.pdf" (currículo) ou "Ana Souza - Carta - Acme.pdf"; sem nome no texto,
 * "curriculo-v2.pdf" ou "carta-v2.pdf"
 */
export function nomePdf(texto: string, vaga: Vaga | null, versao: number, tipo: TipoDocumento): string {
  const limpar = (parte: string | null | undefined): string =>
    (parte ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim()
  const nome = limpar(nomeNoMarkdown(texto))
  if (!nome) return `${tipo}-v${versao}.pdf`
  const partes = [nome, tipo === 'carta' ? 'Carta' : '', limpar(vaga?.empresa)]
  return `${partes.filter(Boolean).join(' - ')}.pdf`
}

// Só abre PDFs que o próprio app exportou nesta sessão
export const exportados = new Set<string>()

/** Pergunta onde salvar (sugerindo `sugestao`) e devolve o caminho com .pdf, ou null */
export async function escolherDestinoPdf(
  win: BrowserWindow | null,
  titulo: string,
  sugestao: string
): Promise<string | null> {
  const opcoes: Electron.SaveDialogOptions = {
    title: titulo,
    defaultPath: sugestao,
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  }
  const escolha = win ? await dialog.showSaveDialog(win, opcoes) : await dialog.showSaveDialog(opcoes)
  if (escolha.canceled || !escolha.filePath) return null
  return /\.pdf$/i.test(escolha.filePath) ? escolha.filePath : `${escolha.filePath}.pdf`
}
