// Currículos da pessoa. Ficam na pasta Jobsmith/curriculos, dentro da pasta Documentos do
// sistema, lida e gravada pelo processo principal do Electron via window.api.
// O primeiro da lista é o currículo padrão.
// As funções que alteram a lista devolvem a lista atualizada, já na ordem salva.

export interface Curriculo {
  /** Nome do arquivo dentro da pasta (serve de id) */
  nome: string
  /** Tamanho em bytes */
  tamanho: number
  /** Data da última alteração, em milissegundos */
  modificadoEm: number
}

export function obterPastaCurriculos(): Promise<string> {
  return window.api.curriculos.pasta()
}

export function listarCurriculos(): Promise<Curriculo[]> {
  return window.api.curriculos.listar()
}

/** Abre a janela do sistema para escolher arquivos e copia os escolhidos para a pasta */
export function importarCurriculos(): Promise<Curriculo[]> {
  return window.api.curriculos.importar()
}

/** Salva a nova ordem; o primeiro nome passa a ser o currículo padrão */
export function reordenarCurriculos(nomes: string[]): Promise<Curriculo[]> {
  return window.api.curriculos.reordenar(nomes)
}

/** Move o arquivo para a lixeira do sistema */
export function removerCurriculo(nome: string): Promise<Curriculo[]> {
  return window.api.curriculos.remover(nome)
}

export function abrirPastaCurriculos(): Promise<void> {
  return window.api.curriculos.abrirPasta()
}
