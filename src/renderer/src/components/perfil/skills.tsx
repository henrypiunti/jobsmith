import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus, X } from 'lucide-react'
import { Secao } from '@/components/secao'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  adicionarSkill,
  definirOndeUsei,
  extrairSkills,
  listarSkills,
  removerSkill,
  TAMANHO_ONDE_USEI,
  type Skill
} from '@/services/skills'

const rotulo = 'font-mono text-[11px] uppercase tracking-wider text-muted-foreground'

export function Skills() {
  const [skills, setSkills] = useState<Skill[]>()
  const [extraindo, setExtraindo] = useState(false)
  const [novaSkill, setNovaSkill] = useState('')
  const [erro, setErro] = useState<string>()
  const [aviso, setAviso] = useState<string>()
  // Skill manual com o "onde usei" aberto para edição
  const [editando, setEditando] = useState<number>()
  const [ondeUsei, setOndeUsei] = useState('')
  const [salvando, setSalvando] = useState(false)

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
      if (editando === skill.id) setEditando(undefined)
    } catch {
      setErro(`Não foi possível remover "${skill.nome}".`)
    }
  }

  function editar(skill: Skill) {
    setErro(undefined)
    setAviso(undefined)
    setEditando(skill.id)
    setOndeUsei(skill.ondeUsei ?? '')
  }

  async function salvarOndeUsei(event: FormEvent, skill: Skill) {
    event.preventDefault()
    setErro(undefined)
    setSalvando(true)
    try {
      const resultado = await definirOndeUsei(skill.id, ondeUsei)
      if ('erro' in resultado) {
        setErro(resultado.erro)
      } else {
        setSkills(resultado.skills)
        setEditando(undefined)
      }
    } catch {
      setErro(`Não foi possível salvar onde você usou "${skill.nome}".`)
    } finally {
      setSalvando(false)
    }
  }

  /** O texto em edição é diferente do salvo (o botão Salvar fica em destaque) */
  const mudou = (skill: Skill) => ondeUsei.trim().replace(/\s+/g, ' ') !== (skill.ondeUsei ?? '')

  const extraidas = skills?.filter((skill) => skill.origem === 'extraida') ?? []
  const manuais = skills?.filter((skill) => skill.origem === 'manual') ?? []

  return (
    <Secao
      titulo="Skills"
      descricao="Lidas do currículo padrão pelo Claude Code ou adicionadas à mão. Filtram as vagas e entram na adaptação do currículo."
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
        <>
          {extraidas.length > 0 && (
            <div className="space-y-2">
              <h3 className={rotulo}>Do currículo</h3>
              <ul className="flex flex-wrap gap-1.5" aria-label="Skills extraídas do currículo">
                {extraidas.map((skill) => (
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
            </div>
          )}

          {manuais.length > 0 && (
            <div className="space-y-2">
              <div className="space-y-1">
                <h3 className={rotulo}>Adicionadas à mão</h3>
                <p className="text-sm text-muted-foreground">
                  Diga onde usou cada uma para ela poder entrar na experiência. Sem isso, ela entra
                  só em Habilidades e no Resumo do currículo adaptado.
                </p>
              </div>
              <ul
                className="max-w-2xl divide-y rounded-md border bg-card"
                aria-label="Skills adicionadas à mão"
              >
                {manuais.map((skill) => (
                  <li key={skill.id} className="flex items-start gap-3 py-1.5 pr-1.5 pl-3">
                    {editando === skill.id ? (
                      <form
                        onSubmit={(event) => salvarOndeUsei(event, skill)}
                        className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
                      >
                        <span className="text-sm">{skill.nome}</span>
                        <Input
                          value={ondeUsei}
                          onChange={(event) => setOndeUsei(event.target.value)}
                          placeholder="Ex.: Projeto X na Acme, 2024"
                          aria-label={`Onde você usou ${skill.nome}`}
                          maxLength={TAMANHO_ONDE_USEI}
                          className="h-8 min-w-48 flex-1"
                          autoFocus
                        />
                        <div className="flex gap-1">
                          <Button
                            type="submit"
                            size="sm"
                            variant={mudou(skill) ? 'default' : 'outline'}
                            disabled={salvando}
                          >
                            Salvar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditando(undefined)}
                            disabled={salvando}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1 py-0.5">
                          <p className="text-sm">{skill.nome}</p>
                          {skill.ondeUsei && (
                            <p className="text-sm break-words text-muted-foreground">
                              {skill.ondeUsei}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => editar(skill)}
                          aria-label={
                            skill.ondeUsei
                              ? `Editar onde você usou ${skill.nome}`
                              : `Dizer onde você usou ${skill.nome}`
                          }
                        >
                          {skill.ondeUsei ? 'Editar' : 'Onde usei'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => remover(skill)}
                          className="text-muted-foreground"
                          aria-label={`Remover ${skill.nome}`}
                        >
                          <X />
                        </Button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </Secao>
  )
}
