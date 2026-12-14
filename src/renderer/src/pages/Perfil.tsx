import { useEffect, useState, type FormEvent } from 'react'
import { Check } from 'lucide-react'
import { Curriculos } from '@/components/perfil/curriculos'
import { Skills } from '@/components/perfil/skills'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Secao } from '@/components/secao'
import { obterPerfil, salvarPerfil, type Perfil as DadosPerfil } from '@/services/perfil'

export default function Perfil() {
  return (
    <div className="mx-auto w-full max-w-4xl px-8 py-2">
      <DadosPessoais />
      <Curriculos />
      <Skills />
    </div>
  )
}

function DadosPessoais() {
  const [salvo, setSalvo] = useState<DadosPerfil>()
  const [nome, setNome] = useState('')
  const [sobrenome, setSobrenome] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [confirmacao, setConfirmacao] = useState(false)

  useEffect(() => {
    let ativo = true
    obterPerfil().then((perfil) => {
      if (!ativo) return
      setSalvo(perfil)
      setNome(perfil.nome)
      setSobrenome(perfil.sobrenome)
    })
    return () => {
      ativo = false
    }
  }, [])

  // Some a mensagem "Alterações salvas" depois de alguns segundos
  useEffect(() => {
    if (!confirmacao) return
    const timer = setTimeout(() => setConfirmacao(false), 2500)
    return () => clearTimeout(timer)
  }, [confirmacao])

  const carregando = salvo === undefined
  const alterado =
    !carregando && (nome.trim() !== salvo.nome || sobrenome.trim() !== salvo.sobrenome)

  async function salvar(event: FormEvent) {
    event.preventDefault()
    if (!alterado) return
    setSalvando(true)
    const perfil = { nome: nome.trim(), sobrenome: sobrenome.trim() }
    try {
      await salvarPerfil(perfil)
      setSalvo(perfil)
      setNome(perfil.nome)
      setSobrenome(perfil.sobrenome)
      setConfirmacao(true)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Secao titulo="Dados pessoais" descricao="Como você quer ser chamado no app.">
      <form onSubmit={salvar} className="max-w-lg space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="perfil-nome">Nome</Label>
            <Input
              id="perfil-nome"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              placeholder={carregando ? 'Carregando...' : 'Seu nome'}
              autoComplete="given-name"
              disabled={carregando}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="perfil-sobrenome">Sobrenome</Label>
            <Input
              id="perfil-sobrenome"
              value={sobrenome}
              onChange={(event) => setSobrenome(event.target.value)}
              placeholder={carregando ? 'Carregando...' : 'Seu sobrenome'}
              autoComplete="family-name"
              disabled={carregando}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="submit"
            variant={alterado ? 'default' : 'outline'}
            disabled={!alterado || salvando}
          >
            {salvando ? 'Salvando...' : 'Salvar'}
          </Button>
          {confirmacao && (
            <span
              className="flex animate-aparecer items-center gap-1.5 text-sm text-muted-foreground"
              role="status"
            >
              <Check className="size-4 animate-destacar" />
              Alterações salvas
            </span>
          )}
        </div>
      </form>
    </Secao>
  )
}
