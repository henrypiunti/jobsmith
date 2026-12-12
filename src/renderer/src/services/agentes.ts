// Agentes FICTÍCIOS (mock) para a fase de front-end.
// Quando o backend estiver pronto, substitua apenas as implementações abaixo,
// mantendo as assinaturas — as telas não precisam mudar.

export interface Agente {
  id: string
  nome: string
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const agentes: Agente[] = [{ id: 'claude', nome: 'Claude' }]

let agentePadraoId = 'claude'

export async function listarAgentes(): Promise<Agente[]> {
  await delay(300) // simula a latência da rede
  return [...agentes]
}

export async function obterAgentePadrao(): Promise<string> {
  await delay(300)
  return agentePadraoId
}

export async function definirAgentePadrao(id: string): Promise<void> {
  await delay(300)
  if (!agentes.some((agente) => agente.id === id)) throw new Error('Agente não encontrado.')
  agentePadraoId = id
}
