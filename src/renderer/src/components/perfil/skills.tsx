import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus, X } from 'lucide-react'
import { Secao } from '@/components/secao'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  adicionarSkill,
  extrairSkills,
  listarSkills,
  removerSkill,
  type Skill
} from '@/services/skills'

export function Skills() {
  const [skills, setSkills] = useState<Skill[]>()
  const [extraindo, setExtraindo] = useState(false)
  const [novaSkill, setNovaSkill] = useState('')
  const [erro, setErro] = useState<string>()
  const [aviso, setAviso] = useState<string>()

  useEffect(() => {
    listarSkills()
      .then(setSkills)
      .catch(() => setErro('Não foi possível carregar as skills.'))
  }, [])

  async function extrair() {
    setErro(undefined)
    setAviso(undefined)
    setExtraindo(true)
    try {
      const resultado = await extrairSkills()
      if ('erro' in resultado) {
        setErro(resultado.erro)
      } else {
        setSkills(resultado.skills)
        setAviso(
          resultado.extraidas === 1
            ? '1 skill extraída do currículo padrão.'
            : `${resultado.extraidas} skills extraídas do currículo padrão.`
        )
      }
    } catch {
      setErro('Não foi possível extrair as skills.')
    } finally {
      setExtraindo(false)
    }
  }

  async function adicionar(event: FormEvent) {
    event.preventDefault()
    if (!novaSkill.trim()) return
    setErro(undefined)
    setAviso(undefined)
    try {
      const resultado = await adicionarSkill(novaSkill)
      if ('erro' in resultado) {
        setErro(resultado.erro)
      } else {
        setSkills(resultado.skills)
        setNovaSkill('')
      }
    } catch {
      setErro('Não foi possível adicionar a skill.')
    }
  }

  async function remover(skill: Skill) {
    setErro(undefined)
    setAviso(undefined)
    try {
      setSkills(await removerSkill(skill.id))
    } catch {
      setErro(`Não foi possível remover "${skill.nome}".`)
    }
  }

  return (
    <Secao
      titulo="Skills"
      descricao="Lidas do currículo padrão pelo Claude Code. Servem para filtrar as vagas."
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={extrair} disabled={extraindo}>
          {extraindo && <Loader2 className="animate-spin" />}
          {extraindo ? 'Lendo o currículo...' : 'Extrair do currículo'}
        </Button>
        <form onSubmit={adicionar} className="flex min-w-0 flex-1 gap-2 sm:max-w-xs">
          <Input
            value={novaSkill}
            onChange={(event) => setNovaSkill(event.target.value)}
            placeholder="Adicionar à mão, ex.: Docker"
            aria-label="Nome da skill"
            maxLength={60}
          />
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            disabled={!novaSkill.trim()}
            aria-label="Adicionar skill"
          >
            <Plus />
          </Button>
        </form>
      </div>

      {extraindo && (
        <div className="max-w-md space-y-2" role="status">
          <p className="text-sm text-muted-foreground">
            O Claude Code está lendo o currículo. Isso pode levar alguns minutos.
          </p>
          <div className="h-0.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full w-2/5 animate-progresso bg-primary" />
          </div>
        </div>
      )}
      {aviso && (
        <p className="animate-aparecer text-sm text-muted-foreground" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="animate-aparecer text-sm text-destructive" role="alert">
          {erro}
        </p>
      )}

      {skills === undefined ? (
        <div className="flex flex-wrap gap-1.5">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-14" />
        </div>
      ) : skills.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma skill ainda. Extraia do currículo padrão ou adicione à mão.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-1.5" aria-label="Suas skills">
          {skills.map((skill) => (
            <li key={skill.id}>
              <Badge
                variant="outline"
                className="gap-0.5 bg-card py-0.5 pr-0.5 pl-2 text-[13px] font-normal"
              >
                {skill.nome}
                <button
                  type="button"
                  onClick={() => remover(skill)}
                  className="flex size-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  aria-label={`Remover ${skill.nome}`}
                >
                  <X />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Secao>
  )
}
