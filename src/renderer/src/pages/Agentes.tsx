import { useEffect, useState, type ComponentType } from 'react'
import { ContaClaude } from '@/components/agentes/conta-claude'
import { ClaudeLogo } from '@/components/logos/claude-logo'
import { Secao } from '@/components/secao'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  definirAgentePadrao,
  listarAgentes,
  obterAgentePadrao,
  type Agente
} from '@/services/agentes'

// Logo exibido antes do nome de cada agente (pelo id vindo do serviço)
const LOGOS: Record<string, ComponentType<{ className?: string }>> = {
  claude: ClaudeLogo
}

export default function Agentes() {
  const [agentes, setAgentes] = useState<Agente[]>([])
  const [agentePadrao, setAgentePadrao] = useState<string>()
  const carregando = agentePadrao === undefined

  useEffect(() => {
    let ativo = true
    Promise.all([listarAgentes(), obterAgentePadrao()]).then(([lista, padrao]) => {
      if (!ativo) return
      setAgentes(lista)
      setAgentePadrao(padrao)
    })
    return () => {
      ativo = false
    }
  }, [])

  function alterarAgentePadrao(id: string) {
    setAgentePadrao(id)
    definirAgentePadrao(id)
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-8 py-2">
      <Secao
        titulo="Agente padrão"
        descricao="A IA que lê seu currículo e a vaga e escreve a versão adaptada."
      >
        <div className="max-w-sm">
          <Select
            value={agentePadrao ?? ''}
            onValueChange={alterarAgentePadrao}
            disabled={carregando}
          >
            <SelectTrigger aria-label="Agente padrão" className="w-full">
              <SelectValue placeholder={carregando ? 'Carregando...' : 'Selecione um agente'} />
            </SelectTrigger>
            <SelectContent>
              {agentes.map((agente) => {
                const Logo = LOGOS[agente.id]
                return (
                  <SelectItem key={agente.id} value={agente.id}>
                    {Logo && <Logo className="size-4" />}
                    {agente.nome}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>
      </Secao>

      <ContaClaude />
    </div>
  )
}
