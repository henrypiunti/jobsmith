// Dados do perfil da pessoa. Por enquanto ficam salvos no próprio app (localStorage).
// Quando o backend estiver pronto, substitua apenas as implementações abaixo,
// mantendo as assinaturas — as telas não precisam mudar.

export interface Perfil {
  nome: string
  sobrenome: string
}

const STORAGE_KEY = 'jobsmith:perfil'

export async function obterPerfil(): Promise<Perfil> {
  try {
    const dados = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return {
      nome: typeof dados.nome === 'string' ? dados.nome : '',
      sobrenome: typeof dados.sobrenome === 'string' ? dados.sobrenome : ''
    }
  } catch {
    return { nome: '', sobrenome: '' }
  }
}

export async function salvarPerfil(perfil: Perfil): Promise<void> {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ nome: perfil.nome.trim(), sobrenome: perfil.sobrenome.trim() })
  )
}
