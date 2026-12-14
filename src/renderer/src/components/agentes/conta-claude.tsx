import { useEffect, useState } from 'react'
import { FolderOpen } from 'lucide-react'
import { Secao } from '@/components/secao'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  definirContaClaude,
  escolherPastaClaude,
  listarContasClaude,
  type ContaClaude as Conta,
  type EstadoContasClaude,
  type ResultadoConta
} from '@/services/claude'

const AUTOMATICA = 'automatica'

const ASSINATURAS: Record<string, string> = {
  free: 'Free',
  pro: 'Pro',
  max: 'Max',
  team: 'Team',
  enterprise: 'Enterprise'
}

function descreverConta(conta: Conta): string {
  if (!conta.logado) return 'Sem login'
  const plano = conta.assinatura
    ? (ASSINATURAS[conta.assinatura] ?? conta.assinatura)
    : conta.metodo === 'claude.ai'
      ? null
      : 'chave de API'
  const nome = conta.email ?? 'Conta sem e-mail'
  return plano ? `${nome} (${plano})` : nome
}

export function ContaClaude() {
  const [estado, setEstado] = useState<EstadoContasClaude>()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string>()

  useEffect(() => {
    let ativo = true
    listarContasClaude()
      .then((resultado) => {
        if (!ativo) return
        if ('erro' in resultado) setErro(resultado.erro)
        else setEstado(resultado.estado)
      })
      .catch(() => ativo && setErro('Não foi possível verificar as contas do Claude Code.'))
    return () => {
      ativo = false
    }
  }, [])

  async function aplicar(acao: () => Promise<ResultadoConta | null>) {
    setErro(undefined)
    setSalvando(true)
    try {
      const resultado = await acao()
      if (!resultado) return // escolha de pasta cancelada
      if ('erro' in resultado) setErro(resultado.erro)
      else setEstado(resultado.estado)
    } catch {
      setErro('Não foi possível salvar a conta escolhida.')
    } finally {
      setSalvando(false)
    }
  }

  const carregando = estado === undefined && !erro
  const contaAmbiente = estado?.contas.find((conta) => conta.pasta === estado.ambiente)
  const semLogin = estado?.contas.filter((conta) => !conta.logado) ?? []

  return (
    <Secao
      titulo="Conta do Claude Code"
      descricao="O app usa a assinatura da conta escolhida, dentro dos limites dela."
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <Select
            value={estado ? (estado.escolhida ?? AUTOMATICA) : ''}
            onValueChange={(valor) =>
              aplicar(() => definirContaClaude(valor === AUTOMATICA ? null : valor))
            }
            disabled={!estado || salvando}
          >
            <SelectTrigger aria-label="Conta do Claude Code" className="w-full">
              <SelectValue placeholder={carregando ? 'Verificando contas...' : 'Selecione uma conta'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUTOMATICA}>
                Automática
                <span className="text-muted-foreground">
                  {contaAmbiente?.logado
                    ? `${descreverConta(contaAmbiente)} · ${contaAmbiente.pastaExibicao}`
                    : 'conta do ambiente em que o app foi aberto'}
                </span>
              </SelectItem>
              {estado?.contas.map((conta) => (
                <SelectItem key={conta.pasta} value={conta.pasta} disabled={!conta.logado}>
                  {descreverConta(conta)}
                  <span className="text-muted-foreground">{conta.pastaExibicao}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="outline"
          onClick={() => aplicar(escolherPastaClaude)}
          disabled={!estado || salvando}
        >
          <FolderOpen />
          Outra pasta...
        </Button>
      </div>

      {erro && (
        <p className="animate-aparecer text-sm text-destructive" role="alert">
          {erro}
        </p>
      )}

      <div className="max-w-2xl space-y-1.5 text-xs leading-relaxed text-muted-foreground">
        <p>
          Na opção automática, o app usa a conta do ambiente em que foi aberto: pelo terminal, a
          da variável CLAUDE_CONFIG_DIR; pelo menu do sistema, normalmente a padrão (~/.claude).
        </p>
        {semLogin.length > 0 && (
          <p>
            Pastas sem login aparecem desativadas. Para entrar, rode{' '}
            <span className="font-mono">CLAUDE_CONFIG_DIR={semLogin[0].pastaExibicao} claude</span>{' '}
            no terminal e use /login.
          </p>
        )}
      </div>
    </Secao>
  )
}
