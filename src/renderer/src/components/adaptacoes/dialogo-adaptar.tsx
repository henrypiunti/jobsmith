import { useEffect, useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { gerarAdaptacao } from '@/services/adaptacoes'
import { listarCurriculos, type Curriculo } from '@/services/curriculos'
import { listarSkills } from '@/services/skills'
import type { Vaga } from '@/services/vagas'

/** O Claude Code não lê DOCX */
const lido = (curriculo: Curriculo) => !/\.docx$/i.test(curriculo.nome)

interface DialogoAdaptarProps {
  vaga: Vaga
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Ao gerar de novo, começa com o currículo base e a instrução da versão aberta */
  baseInicial?: string
  instrucaoInicial?: string
  onIrParaPerfil: () => void
}

/**
 * Pede a adaptação: escolha do currículo base, uma instrução opcional e, se houver skills
 * adicionadas à mão no perfil, se elas entram
 */
export function DialogoAdaptar({
  vaga,
  open,
  onOpenChange,
  baseInicial,
  instrucaoInicial,
  onIrParaPerfil
}: DialogoAdaptarProps) {
  const [curriculos, setCurriculos] = useState<Curriculo[]>()
  const [base, setBase] = useState('')
  const [instrucao, setInstrucao] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  // Quantas skills foram adicionadas à mão no perfil (a opção só aparece se houver)
  const [skillsManuais, setSkillsManuais] = useState(0)
  const [usarSkills, setUsarSkills] = useState(true)

  // A cada abertura, relê a pasta (a pessoa pode ter importado um currículo) e volta ao início
  useEffect(() => {
    if (!open) return
    let ativo = true
    setErro(undefined)
    setInstrucao(instrucaoInicial ?? '')
    setCurriculos(undefined)
    setUsarSkills(true)
    listarSkills()
      .then((skills) => {
        if (ativo) setSkillsManuais(skills.filter((skill) => skill.origem === 'manual').length)
      })
      .catch(() => {
        if (ativo) setSkillsManuais(0)
      })
    listarCurriculos().then((lista) => {
      if (!ativo) return
      setCurriculos(lista)
      const inicial = lista.find((curriculo) => curriculo.nome === baseInicial && lido(curriculo))
      // Sem base anterior, o currículo padrão (o primeiro), se for lido
      setBase((inicial ?? lista.find(lido))?.nome ?? '')
    })
    return () => {
      ativo = false
    }
  }, [open, baseInicial, instrucaoInicial])

  async function gerar(event?: FormEvent) {
    event?.preventDefault()
    if (!base || enviando) return
    setEnviando(true)
    setErro(undefined)
    try {
      const comSkills = skillsManuais > 0 && usarSkills
      const resultado = await gerarAdaptacao(vaga.id, base, instrucao, comSkills)
      if ('erro' in resultado) setErro(resultado.erro)
      else onOpenChange(false)
    } catch {
      setErro('Não foi possível iniciar a adaptação.')
    } finally {
      setEnviando(false)
    }
  }

  const padrao = curriculos?.[0]?.nome

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="gap-1.5 px-6 pt-6 pb-5 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">
            Adaptar currículo
          </DialogTitle>
          <DialogDescription>
            {vaga.titulo} · {vaga.empresa}
          </DialogDescription>
        </DialogHeader>

        {curriculos !== undefined && curriculos.length === 0 ? (
          <div className="space-y-3 border-t px-6 py-5">
            <p className="text-sm text-muted-foreground">
              Importe seu currículo em Perfil para poder adaptá-lo.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onIrParaPerfil()
              }}
            >
              Ir para Perfil
            </Button>
          </div>
        ) : (
          <form onSubmit={gerar}>
            <div className="space-y-5 border-t px-6 py-5">
              <div className="space-y-2">
                <Label htmlFor="adaptar-base">Currículo base</Label>
                <Select value={base} onValueChange={setBase} disabled={!curriculos}>
                  <SelectTrigger id="adaptar-base" className="w-full">
                    <SelectValue placeholder={curriculos ? 'Escolha um currículo' : 'Carregando...'} />
                  </SelectTrigger>
                  <SelectContent>
                    {curriculos?.map((curriculo) => (
                      <SelectItem
                        key={curriculo.nome}
                        value={curriculo.nome}
                        disabled={!lido(curriculo)}
                      >
                        <span className="truncate">{curriculo.nome}</span>
                        {!lido(curriculo) ? (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            DOCX não é lido
                          </span>
                        ) : (
                          curriculo.nome === padrao && (
                            <span className="font-mono text-[11px] text-muted-foreground">
                              padrão
                            </span>
                          )
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {curriculos && curriculos.length > 0 && !curriculos.some(lido) && (
                  <p className="text-sm text-muted-foreground">
                    O Claude Code não lê DOCX. Importe o currículo em PDF, Markdown ou texto.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="adaptar-instrucao">
                  Instrução <span className="font-normal text-muted-foreground">(opcional)</span>
                </Label>
                <Textarea
                  id="adaptar-instrucao"
                  value={instrucao}
                  onChange={(event) => setInstrucao(event.target.value)}
                  placeholder="Ex.: dê mais destaque à experiência com React."
                  maxLength={1000}
                  className="max-h-40 min-h-20 resize-none"
                />
              </div>

              {skillsManuais > 0 && (
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="adaptar-skills"
                    checked={usarSkills}
                    onCheckedChange={(valor) => setUsarSkills(valor === true)}
                    className="mt-0.5"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="adaptar-skills">Usar as skills do perfil</Label>
                    <p className="text-sm text-muted-foreground">
                      {skillsManuais === 1
                        ? '1 adicionada à mão.'
                        : `${skillsManuais} adicionadas à mão.`}{' '}
                      Entram em Habilidades e no Resumo, e na experiência só onde você disse que
                      usou.
                    </p>
                  </div>
                </div>
              )}

              <p className="text-sm leading-relaxed text-muted-foreground">
                {!vaga.descricao && 'A vaga não tem descrição: a adaptação usa o título e o cargo. '}
                O Claude Code só reescreve, reordena e destaca o que já está no currículo
                {skillsManuais > 0 && usarSkills && ' e nas skills do perfil'}. Nada é inventado e
                o original não é alterado.
              </p>

              {erro && (
                <p className="animate-aparecer text-sm text-destructive" role="alert">
                  {erro}
                </p>
              )}
            </div>

            <DialogFooter className="border-t px-6 py-4">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={!base || enviando}>
                {enviando && <Loader2 className="animate-spin" />}
                Adaptar
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
