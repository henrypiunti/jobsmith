// Janela do app (Windows e Linux): sem a barra do sistema, os botões de minimizar, maximizar e
// fechar são desenhados pela tela, no cabeçalho, e pedem as ações ao processo principal.
// No macOS fica a barra do sistema e estes botões não aparecem.

/** true quando a tela desenha os próprios botões da janela */
export const temControlesProprios = window.api.janela.controlesProprios

export function minimizarJanela(): Promise<void> {
  return window.api.janela.minimizar()
}

/** Maximiza ou, se já estiver maximizada, restaura */
export function alternarMaximizarJanela(): Promise<void> {
  return window.api.janela.alternarMaximizar()
}

export function fecharJanela(): Promise<void> {
  return window.api.janela.fechar()
}

export function janelaMaximizada(): Promise<boolean> {
  return window.api.janela.maximizada()
}

/** Retorna a função para cancelar a inscrição */
export function aoMudarMaximizada(callback: (maximizada: boolean) => void): () => void {
  return window.api.janela.aoMudarMaximizada(callback)
}
