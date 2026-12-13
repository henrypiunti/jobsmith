import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Sparkles, X } from 'lucide-react'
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-semibold tracking-tight">Skills</h3>
          <p className="text-sm text-muted-foreground">
            Extraídas do currículo padrão pelo Claude Code. Usadas para filtrar as vagas.
          </p>
        </div>
        <Button onClick={extrair} disabled={extraindo}>
          <Sparkles className="size-4" />
          {extraindo ? 'Extraindo...' : 'Extrair do currículo'}
        </Button>
      </div>

      {extraindo && (
        <p className="text-sm text-muted-foreground" role="status">
          O Claude Code está lendo o currículo. Isso pode levar alguns minutos.
        </p>
      )}
      {aviso && (
        <p className="text-sm text-muted-foreground" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="text-sm text-destructive" role="alert">
          {erro}
        </p>
      )}

      {skills === undefined ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-14 rounded-full" />
        </div>
      ) : skills.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">Nenhuma skill ainda</p>
          <p className="text-sm text-muted-foreground">
            Extraia do currículo padrão ou adicione à mão.
          </p>
        </div>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li key={skill.id}>
              <Badge variant="secondary" className="gap-0.5 py-0.5 pr-0.5 pl-2.5 text-sm font-normal">
                {skill.nome}
                <button
                  type="button"
                  onClick={() => remover(skill)}
                  className="flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  aria-label={`Remover ${skill.nome}`}
                >
                  <X />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={adicionar} className="flex max-w-sm gap-2">
        <Input
          value={novaSkill}
          onChange={(event) => setNovaSkill(event.target.value)}
          placeholder="Adicionar skill, ex.: Docker"
          aria-label="Nome da skill"
          maxLength={60}
        />
        <Button type="submit" variant="outline" disabled={!novaSkill.trim()}>
          <Plus className="size-4" />
          Adicionar
        </Button>
      </form>
    </div>
  )
}
