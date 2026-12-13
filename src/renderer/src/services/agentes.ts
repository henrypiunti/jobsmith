// Agentes de IA disponíveis no app e o agente padrão (em memória por enquanto).

export interface Agente {
  id: string
  nome: string
}

const agentes: Agente[] = [{ id: 'claude', nome: 'Claude' }]

let agentePadraoId = 'claude'

export async function listarAgentes(): Promise<Agente[]> {
  return [...agentes]
}

export async function obterAgentePadrao(): Promise<string> {
  return agentePadraoId
}

export async function definirAgentePadrao(id: string): Promise<void> {
  if (!agentes.some((agente) => agente.id === id)) throw new Error('Agente não encontrado.')
  agentePadraoId = id
}
