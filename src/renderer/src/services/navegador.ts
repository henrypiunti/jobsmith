// Navegador integrado: sites sugeridos na página inicial e o texto selecionado nas páginas.

export interface SiteSugerido {
  nome: string
  url: string
}

export async function listarSitesSugeridos(): Promise<SiteSugerido[]> {
  return [
    { nome: 'LinkedIn', url: 'https://www.linkedin.com/jobs/' },
    { nome: 'Indeed', url: 'https://br.indeed.com/' },
    { nome: 'Gupy', url: 'https://portal.gupy.io/' },
    { nome: 'Catho', url: 'https://www.catho.com.br/vagas/' },
    { nome: 'InfoJobs', url: 'https://www.infojobs.com.br/' },
    { nome: 'Vagas.com', url: 'https://www.vagas.com.br/' }
  ]
}

/**
 * Avisa quando a pessoa seleciona um texto na página aberta no navegador integrado.
 * Retorna a função para cancelar a inscrição.
 */
export function aoSelecionarTexto(callback: (texto: string) => void): () => void {
  return window.api.navegador.aoSelecionarTexto(callback)
}
