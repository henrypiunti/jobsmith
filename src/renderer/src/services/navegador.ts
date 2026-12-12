// Sites sugeridos na página inicial do navegador integrado (lista FICTÍCIA/fixa por enquanto).
// Quando o backend estiver pronto, a lista pode vir de lá sem mudar a tela.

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
