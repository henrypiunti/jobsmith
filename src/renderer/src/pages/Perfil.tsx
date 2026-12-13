import { useEffect, useState, type FormEvent } from 'react'
import { Check } from 'lucide-react'
import { Curriculos } from '@/components/perfil/curriculos'
import { Skills } from '@/components/perfil/skills'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { obterPerfil, salvarPerfil, type Perfil as DadosPerfil } from '@/services/perfil'

export default function Perfil() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 p-8">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Perfil</h2>
        <p className="text-sm text-muted-foreground">Seus dados e os currículos usados pelo app.</p>
      </div>

      <section className="space-y-6">
        <div className="space-y-1">
          <h3 className="font-semibold tracking-tight">Dados pessoais</h3>
          <p className="text-sm text-muted-foreground">Como você quer ser identificado no app.</p>
        </div>
        <DadosPessoais />
      </section>

      <Separator />

      <section>
        <Curriculos />
      </section>

      <Separator />

      <section>
        <Skills />
      </section>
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
    <form onSubmit={salvar} className="max-w-xl space-y-6">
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
        <Button type="submit" disabled={!alterado || salvando}>
          {salvando ? 'Salvando...' : 'Salvar'}
        </Button>
        {confirmacao && (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
            <Check className="size-4" />
            Alterações salvas
          </span>
        )}
      </div>
    </form>
  )
}
