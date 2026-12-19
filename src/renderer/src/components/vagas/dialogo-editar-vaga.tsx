import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { MODALIDADE_LABEL } from '@/lib/format'
import { editarVaga, type Modalidade, type Vaga } from '@/services/vagas'

/** Valor do seletor para "modalidade não informada" (o Select não aceita valor vazio) */
const SEM_MODALIDADE = 'nao-informada'

interface Campos {
  titulo: string
  empresa: string
  cargo: string
  modalidade: Modalidade | typeof SEM_MODALIDADE
  cidade: string
  estado: string
  pais: string
  descricao: string
}

type Erros = Partial<Record<'titulo' | 'empresa', string>>

function camposDa(vaga: Vaga): Campos {
  return {
    titulo: vaga.titulo,
    empresa: vaga.empresa,
    cargo: vaga.cargo,
    modalidade: vaga.modalidade ?? SEM_MODALIDADE,
    cidade: vaga.cidade,
    estado: vaga.estado,
    pais: vaga.pais,
    descricao: vaga.descricao
  }
}

const igual = (a: Campos, b: Campos) =>
  (Object.keys(a) as (keyof Campos)[]).every((campo) => a[campo].trim() === b[campo].trim())

/** Título, cargo e descrição: o que muda as palavras-chave extraídas da vaga */
const mudouTexto = (a: Campos, b: Campos) =>
  (['titulo', 'cargo', 'descricao'] as const).some((campo) => a[campo].trim() !== b[campo].trim())

const opcional = (texto: string) => texto.trim() || undefined

interface DialogoEditarVagaProps {
  vaga: Vaga
  open: boolean
  onOpenChange: (open: boolean) => void
  /** A vaga já tem currículo adaptado (as palavras-chave dela já foram extraídas) */
  adaptada: boolean
  onSalva: (vaga: Vaga) => void
}

/** Edita os dados de uma vaga. O link não muda. */
export function DialogoEditarVaga({
  vaga,
  open,
  onOpenChange,
  adaptada,
  onSalva
}: DialogoEditarVagaProps) {
  const [campos, setCampos] = useState<Campos>(() => camposDa(vaga))
  const [erros, setErros] = useState<Erros>({})
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string>()
  const prefixo = useId()

  // A cada abertura, começa com os dados atuais da vaga
  useEffect(() => {
    if (!open) return
    setCampos(camposDa(vaga))
    setErros({})
    setErro(undefined)
  }, [open, vaga.id])

  const originais = camposDa(vaga)
  const alterado = !igual(campos, originais)

  function alterar<K extends keyof Campos>(campo: K, valor: Campos[K]) {
    setCampos((atual) => ({ ...atual, [campo]: valor }))
    if (campo in erros) setErros((atual) => ({ ...atual, [campo]: undefined }))
    setErro(undefined)
  }

  async function salvar(event: FormEvent) {
    event.preventDefault()
    if (!alterado || salvando) return
    const novosErros: Erros = {}
    if (!campos.titulo.trim()) novosErros.titulo = 'Informe o título da vaga.'
    if (!campos.empresa.trim()) novosErros.empresa = 'Informe a empresa.'
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    setSalvando(true)
    setErro(undefined)
    try {
      const atualizada = await editarVaga(vaga.id, {
        titulo: campos.titulo.trim(),
        empresa: campos.empresa.trim(),
        cargo: opcional(campos.cargo),
        cidade: opcional(campos.cidade),
        estado: opcional(campos.estado),
        pais: opcional(campos.pais),
        modalidade: campos.modalidade === SEM_MODALIDADE ? undefined : campos.modalidade,
        descricao: opcional(campos.descricao)
      })
      onSalva(atualizada)
      onOpenChange(false)
    } catch {
      setErro('Não foi possível salvar as alterações. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  const id = (campo: string) => `${prefixo}-${campo}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="gap-1.5 px-6 pt-6 pb-5 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">Editar vaga</DialogTitle>
          <DialogDescription className="truncate font-mono text-xs" title={vaga.site.url}>
            {vaga.site.url}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={salvar} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto border-t px-6 py-5">
            <Campo id={id('titulo')} label="Título" obrigatorio erro={erros.titulo}>
              <Input
                id={id('titulo')}
                value={campos.titulo}
                onChange={(e) => alterar('titulo', e.target.value)}
                aria-invalid={erros.titulo ? true : undefined}
                aria-describedby={erros.titulo ? `${id('titulo')}-erro` : undefined}
                aria-required
              />
            </Campo>

            <Campo id={id('empresa')} label="Empresa" obrigatorio erro={erros.empresa}>
              <Input
                id={id('empresa')}
                value={campos.empresa}
                onChange={(e) => alterar('empresa', e.target.value)}
                aria-invalid={erros.empresa ? true : undefined}
                aria-describedby={erros.empresa ? `${id('empresa')}-erro` : undefined}
                aria-required
              />
            </Campo>

            <div className="grid grid-cols-2 gap-3">
              <Campo id={id('cargo')} label="Cargo">
                <Input
                  id={id('cargo')}
                  value={campos.cargo}
                  onChange={(e) => alterar('cargo', e.target.value)}
                  placeholder="Ex.: Desenvolvedor"
                />
              </Campo>
              <Campo id={id('modalidade')} label="Modalidade">
                <Select
                  value={campos.modalidade}
                  onValueChange={(valor) => alterar('modalidade', valor as Campos['modalidade'])}
                >
                  <SelectTrigger id={id('modalidade')} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SEM_MODALIDADE}>Não informada</SelectItem>
                    {(Object.keys(MODALIDADE_LABEL) as Modalidade[]).map((modalidade) => (
                      <SelectItem key={modalidade} value={modalidade}>
                        {MODALIDADE_LABEL[modalidade]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Campo>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Campo id={id('cidade')} label="Cidade">
                <Input
                  id={id('cidade')}
                  value={campos.cidade}
                  onChange={(e) => alterar('cidade', e.target.value)}
                />
              </Campo>
              <Campo id={id('estado')} label="Estado">
                <Input
                  id={id('estado')}
                  value={campos.estado}
                  onChange={(e) => alterar('estado', e.target.value)}
                  placeholder="Ex.: SP"
                />
              </Campo>
              <Campo id={id('pais')} label="País">
                <Input
                  id={id('pais')}
                  value={campos.pais}
                  onChange={(e) => alterar('pais', e.target.value)}
                  placeholder="Ex.: Brasil"
                />
              </Campo>
            </div>

            <Campo id={id('descricao')} label="Descrição">
              <Textarea
                id={id('descricao')}
                value={campos.descricao}
                onChange={(e) => alterar('descricao', e.target.value)}
                placeholder="Responsabilidades, requisitos, benefícios..."
                className="max-h-80 min-h-40"
              />
            </Campo>

            {adaptada && mudouTexto(campos, originais) && (
              <p className="animate-aparecer text-sm text-muted-foreground">
                Com o título, o cargo ou a descrição alterados, as palavras-chave da vaga são
                extraídas de novo na próxima adaptação.
              </p>
            )}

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
            <Button
              type="submit"
              variant={alterado ? 'default' : 'outline'}
              disabled={!alterado || salvando}
            >
              {salvando && <Loader2 className="animate-spin" />}
              Salvar alterações
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface CampoProps {
  id: string
  label: string
  obrigatorio?: boolean
  erro?: string
  children: ReactNode
}

/** Rótulo + controle + mensagem de erro */
function Campo({ id, label, obrigatorio, erro, children }: CampoProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}
        {obrigatorio && (
          <span className="text-muted-foreground" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {children}
      {erro && (
        <p id={`${id}-erro`} className="animate-aparecer text-xs text-destructive">
          {erro}
        </p>
      )}
    </div>
  )
}
