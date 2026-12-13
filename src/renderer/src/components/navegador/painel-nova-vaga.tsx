import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import { CircleCheck, Link2, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import {
  buscarVagaPorUrl,
  criarVaga,
  VagaDuplicadaError,
  type Modalidade,
  type Moeda,
  type PeriodoSalario,
  type Salario,
  type VagaManual
} from '@/services/vagas'

interface PainelNovaVagaProps {
  /** Página aberta no navegador ('' se nenhuma) */
  url: string
  onVerSelecionadas: () => void
}

interface Campos {
  titulo: string
  empresa: string
  cargo: string
  modalidade: Modalidade | ''
  cidade: string
  estado: string
  pais: string
  salarioMin: string
  salarioMax: string
  moeda: Moeda
  periodo: PeriodoSalario
  descricao: string
}

type Erros = Partial<Record<keyof Campos, string>>

const VAZIO: Campos = {
  titulo: '',
  empresa: '',
  cargo: '',
  modalidade: '',
  cidade: '',
  estado: '',
  pais: '',
  salarioMin: '',
  salarioMax: '',
  moeda: 'BRL',
  periodo: 'mes',
  descricao: ''
}

/** "7.500,50" / "7500.5" / "7500" → número; vazio ou inválido → null */
function lerValor(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, '')
  if (!limpo) return null
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  const valor = Number(normalizado)
  return Number.isFinite(valor) && valor > 0 ? valor : null
}

function validar(campos: Campos): Erros {
  const erros: Erros = {}
  if (!campos.titulo.trim()) erros.titulo = 'Informe o título da vaga.'
  if (!campos.empresa.trim()) erros.empresa = 'Informe a empresa.'
  const min = lerValor(campos.salarioMin)
  const max = lerValor(campos.salarioMax)
  if (campos.salarioMin.trim() && min === null) erros.salarioMin = 'Valor inválido.'
  if (campos.salarioMax.trim() && max === null) erros.salarioMax = 'Valor inválido.'
  if (max !== null && min === null && !erros.salarioMin) erros.salarioMin = 'Informe o mínimo.'
  if (min !== null && max !== null && max < min) erros.salarioMax = 'Menor que o mínimo.'
  return erros
}

function montarSalario(campos: Campos): Salario | null {
  const min = lerValor(campos.salarioMin)
  if (min === null) return null
  const max = lerValor(campos.salarioMax) ?? undefined
  return { min, max, moeda: campos.moeda, periodo: campos.periodo }
}

const opcional = (texto: string) => texto.trim() || undefined

export function PainelNovaVaga({ url, onVerSelecionadas }: PainelNovaVagaProps) {
  const [campos, setCampos] = useState<Campos>(VAZIO)
  const [erros, setErros] = useState<Erros>({})
  const [salvando, setSalvando] = useState(false)
  const [salva, setSalva] = useState<VagaManual | null>(null)
  const [duplicada, setDuplicada] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const temPagina = url !== ''

  // Avisa se o link da página atual já foi salvo
  useEffect(() => {
    let ativo = true
    if (!temPagina) {
      setDuplicada(false)
      return
    }
    buscarVagaPorUrl(url).then((vaga) => ativo && setDuplicada(vaga !== null))
    return () => {
      ativo = false
    }
  }, [url, temPagina, salva])

  function alterar<K extends keyof Campos>(campo: K, valor: Campos[K]) {
    setCampos((atual) => ({ ...atual, [campo]: valor }))
    if (erros[campo]) setErros((atual) => ({ ...atual, [campo]: undefined }))
    setSalva(null)
    setErroGeral(null)
  }

  async function salvar(event: FormEvent) {
    event.preventDefault()
    const novosErros = validar(campos)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0 || !temPagina) return

    setSalvando(true)
    setErroGeral(null)
    try {
      const vaga = await criarVaga({
        titulo: campos.titulo,
        empresa: campos.empresa,
        url,
        cargo: opcional(campos.cargo),
        cidade: opcional(campos.cidade),
        estado: opcional(campos.estado),
        pais: opcional(campos.pais),
        modalidade: campos.modalidade || undefined,
        salario: montarSalario(campos),
        descricao: opcional(campos.descricao)
      })
      setCampos(VAZIO)
      setSalva(vaga)
    } catch (erro) {
      if (erro instanceof VagaDuplicadaError) setDuplicada(true)
      else setErroGeral('Não foi possível salvar a vaga. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <aside className="flex w-96 shrink-0 flex-col border-l bg-background">
      <div className="space-y-1 border-b px-6 py-4">
        <h2 className="font-semibold tracking-tight">Nova vaga</h2>
        <p className="text-sm text-muted-foreground">
          Encontrou uma vaga? Preencha os dados e salve em Selecionadas.
        </p>
      </div>

      <form onSubmit={salvar} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {salva && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-lg border bg-muted/40 p-3 text-sm"
            >
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-medium">Vaga salva</p>
                <p className="truncate text-muted-foreground">
                  {salva.titulo} · {salva.empresa}
                </p>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0"
                  onClick={onVerSelecionadas}
                >
                  Ver em Selecionadas
                </Button>
              </div>
            </div>
          )}

          <Campo id="titulo" label="Título" obrigatorio erro={erros.titulo}>
            {(props) => (
              <Input
                {...props}
                value={campos.titulo}
                onChange={(e) => alterar('titulo', e.target.value)}
                placeholder="Ex.: Desenvolvedor Front-end Pleno"
              />
            )}
          </Campo>

          <Campo id="empresa" label="Empresa" obrigatorio erro={erros.empresa}>
            {(props) => (
              <Input
                {...props}
                value={campos.empresa}
                onChange={(e) => alterar('empresa', e.target.value)}
              />
            )}
          </Campo>

          <div className="grid grid-cols-2 gap-3">
            <Campo id="cargo" label="Cargo">
              {(props) => (
                <Input
                  {...props}
                  value={campos.cargo}
                  onChange={(e) => alterar('cargo', e.target.value)}
                  placeholder="Ex.: Desenvolvedor"
                />
              )}
            </Campo>
            <Campo id="modalidade" label="Modalidade">
              {(props) => (
                <Select
                  value={campos.modalidade}
                  onValueChange={(valor) => alterar('modalidade', valor as Modalidade)}
                >
                  <SelectTrigger {...props} className="w-full">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(MODALIDADE_LABEL) as Modalidade[]).map((modalidade) => (
                      <SelectItem key={modalidade} value={modalidade}>
                        {MODALIDADE_LABEL[modalidade]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Campo>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Campo id="cidade" label="Cidade">
              {(props) => (
                <Input
                  {...props}
                  value={campos.cidade}
                  onChange={(e) => alterar('cidade', e.target.value)}
                />
              )}
            </Campo>
            <Campo id="estado" label="Estado">
              {(props) => (
                <Input
                  {...props}
                  value={campos.estado}
                  onChange={(e) => alterar('estado', e.target.value)}
                  placeholder="Ex.: SP"
                />
              )}
            </Campo>
          </div>

          <Campo id="pais" label="País">
            {(props) => (
              <Input
                {...props}
                value={campos.pais}
                onChange={(e) => alterar('pais', e.target.value)}
                placeholder="Ex.: Brasil"
              />
            )}
          </Campo>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Salário</legend>
            <div className="grid grid-cols-2 gap-3">
              <Campo id="salario-min" label="Mínimo" rotuloDiscreto erro={erros.salarioMin}>
                {(props) => (
                  <Input
                    {...props}
                    inputMode="decimal"
                    value={campos.salarioMin}
                    onChange={(e) => alterar('salarioMin', e.target.value)}
                    placeholder="Ex.: 5.000"
                  />
                )}
              </Campo>
              <Campo id="salario-max" label="Máximo" rotuloDiscreto erro={erros.salarioMax}>
                {(props) => (
                  <Input
                    {...props}
                    inputMode="decimal"
                    value={campos.salarioMax}
                    onChange={(e) => alterar('salarioMax', e.target.value)}
                    placeholder="Opcional"
                  />
                )}
              </Campo>
              <Select value={campos.moeda} onValueChange={(v) => alterar('moeda', v as Moeda)}>
                <SelectTrigger aria-label="Moeda" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BRL">Real (R$)</SelectItem>
                  <SelectItem value="USD">Dólar (US$)</SelectItem>
                  <SelectItem value="EUR">Euro (€)</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={campos.periodo}
                onValueChange={(v) => alterar('periodo', v as PeriodoSalario)}
              >
                <SelectTrigger aria-label="Período do salário" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mes">Por mês</SelectItem>
                  <SelectItem value="ano">Por ano</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">Deixe em branco se for a combinar.</p>
          </fieldset>

          <Campo id="descricao" label="Descrição">
            {(props) => (
              <Textarea
                {...props}
                value={campos.descricao}
                onChange={(e) => alterar('descricao', e.target.value)}
                placeholder="Responsabilidades, requisitos, benefícios..."
                className="min-h-32"
              />
            )}
          </Campo>
        </div>

        <div className="space-y-3 border-t px-6 py-4">
          {temPagina ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground" title={url}>
              <Link2 className="size-4 shrink-0" />
              <span className="truncate">{url}</span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Abra a página da vaga no navegador para salvá-la.
            </p>
          )}
          {duplicada && (
            <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
              <TriangleAlert className="size-4 shrink-0" />
              Você já salvou esta vaga.
            </p>
          )}
          {erroGeral && (
            <p role="alert" className="text-xs text-destructive">
              {erroGeral}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={!temPagina || duplicada || salvando}>
            {salvando ? 'Salvando...' : 'Salvar vaga'}
          </Button>
        </div>
      </form>
    </aside>
  )
}

interface CampoProps {
  id: string
  label: string
  obrigatorio?: boolean
  rotuloDiscreto?: boolean
  erro?: string
  children: (props: {
    id: string
    'aria-invalid'?: boolean
    'aria-describedby'?: string
    'aria-required'?: boolean
  }) => ReactNode
}

/** Rótulo + controle + mensagem de erro, com os atributos de acessibilidade ligados */
function Campo({ id, label, obrigatorio, rotuloDiscreto, erro, children }: CampoProps) {
  const prefixo = useId()
  const controleId = `${prefixo}-${id}`
  const erroId = `${controleId}-erro`

  return (
    <div className="space-y-2">
      <Label
        htmlFor={controleId}
        className={rotuloDiscreto ? 'text-xs font-normal text-muted-foreground' : undefined}
      >
        {label}
        {obrigatorio && (
          <span className="text-muted-foreground" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {children({
        id: controleId,
        'aria-invalid': erro ? true : undefined,
        'aria-describedby': erro ? erroId : undefined,
        'aria-required': obrigatorio || undefined
      })}
      {erro && (
        <p id={erroId} className="text-xs text-destructive">
          {erro}
        </p>
      )}
    </div>
  )
}
