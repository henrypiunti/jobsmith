import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode
} from 'react'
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
import { cn } from '@/lib/utils'
import { aoSelecionarTexto } from '@/services/navegador'
import {
  buscarVagaPorUrl,
  criarVaga,
  VagaDuplicadaError,
  type Modalidade,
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
  descricao: string
}

type Erros = Partial<Record<keyof Campos, string>>

/**
 * Campos que recebem o texto selecionado na página, na ordem em que o destino avança.
 * A descrição acumula as seleções; os demais são substituídos.
 */
const CAMPOS_TEXTO = ['titulo', 'empresa', 'cargo', 'cidade', 'estado', 'pais', 'descricao'] as const
type CampoTexto = (typeof CAMPOS_TEXTO)[number]

const ehCampoTexto = (valor: unknown): valor is CampoTexto =>
  CAMPOS_TEXTO.includes(valor as CampoTexto)

/** Texto de uma linha: espaços e quebras de linha viram um espaço só */
const limparLinha = (texto: string) => texto.replace(/\s+/g, ' ').trim()

/** Texto com parágrafos: tira espaços no fim das linhas e linhas vazias em excesso */
const limparParagrafos = (texto: string) =>
  texto
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\u00a0]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const VAZIO: Campos = {
  titulo: '',
  empresa: '',
  cargo: '',
  modalidade: '',
  cidade: '',
  estado: '',
  pais: '',
  descricao: ''
}

function validar(campos: Campos): Erros {
  const erros: Erros = {}
  if (!campos.titulo.trim()) erros.titulo = 'Informe o título da vaga.'
  if (!campos.empresa.trim()) erros.empresa = 'Informe a empresa.'
  return erros
}

const opcional = (texto: string) => texto.trim() || undefined

export function PainelNovaVaga({ url, onVerSelecionadas }: PainelNovaVagaProps) {
  const [campos, setCampos] = useState<Campos>(VAZIO)
  const [erros, setErros] = useState<Erros>({})
  const [salvando, setSalvando] = useState(false)
  const [salva, setSalva] = useState<VagaManual | null>(null)
  const [duplicada, setDuplicada] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  // Campo que recebe o texto selecionado na página (fica marcado mesmo sem o foco, que vai
  // para a página quando a pessoa clica nela)
  const [destino, setDestino] = useState<CampoTexto | null>(null)
  const destinoRef = useRef(destino)
  const camposRef = useRef(campos)
  useEffect(() => {
    destinoRef.current = destino
    camposRef.current = campos
  })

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

  // Texto selecionado na página → campo de destino. Nos campos de uma linha, o destino
  // avança para o próximo campo vazio, para preencher tudo em sequência.
  useEffect(
    () =>
      aoSelecionarTexto((texto) => {
        const campo = destinoRef.current
        if (!campo) return
        const atuais = camposRef.current

        if (campo === 'descricao') {
          const trecho = limparParagrafos(texto)
          if (!trecho) return
          const anterior = atuais.descricao.trimEnd()
          alterar('descricao', anterior ? `${anterior}\n\n${trecho}` : trecho)
          return
        }

        const valor = limparLinha(texto)
        if (!valor) return
        alterar(campo, valor)
        const depois = CAMPOS_TEXTO.slice(CAMPOS_TEXTO.indexOf(campo) + 1)
        setDestino(depois.find((proximo) => !atuais[proximo].trim()) ?? null)
      }),
    // alterar só usa setters estáveis; o restante vem das refs
    []
  )

  // O campo de destino é o último campo de texto que recebeu o foco; outros controles
  // (seletores, botões) desmarcam
  function aoFocar(event: FocusEvent<HTMLFormElement>) {
    const campo = (event.target as HTMLElement).closest<HTMLElement>('[data-campo]')?.dataset.campo
    setDestino(ehCampoTexto(campo) ? campo : null)
  }

  function aoTeclar(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape') setDestino(null)
  }

  const alvo = (campo: CampoTexto) => ({ campo, ativo: destino === campo })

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
        descricao: opcional(campos.descricao)
      })
      setCampos(VAZIO)
      setDestino(null)
      setSalva(vaga)
    } catch (erro) {
      if (erro instanceof VagaDuplicadaError) setDuplicada(true)
      else setErroGeral('Não foi possível salvar a vaga. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <aside className="flex w-96 shrink-0 animate-in flex-col border-l bg-card duration-200 ease-out-expo fade-in slide-in-from-right-2">
      <div className="space-y-1 border-b px-6 py-4">
        <h2 className="font-semibold tracking-tight">Nova vaga</h2>
        <p className="text-sm text-muted-foreground">
          Clique num campo e selecione o texto na página para preenchê-lo. Depois, salve em
          Selecionadas.
        </p>
      </div>

      <form
        onSubmit={salvar}
        onFocus={aoFocar}
        onKeyDown={aoTeclar}
        noValidate
        className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {salva && (
            <div
              key={salva.titulo + salva.empresa}
              role="status"
              className="flex animate-surgir items-start gap-3 rounded-lg border bg-muted/40 p-3 text-sm"
            >
              <CircleCheck className="mt-0.5 size-4 shrink-0 animate-destacar text-primary delay-100" />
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

          <Campo id="titulo" label="Título" {...alvo('titulo')} obrigatorio erro={erros.titulo}>
            {(props) => (
              <Input
                {...props}
                value={campos.titulo}
                onChange={(e) => alterar('titulo', e.target.value)}
                placeholder="Ex.: Desenvolvedor Front-end Pleno"
              />
            )}
          </Campo>

          <Campo id="empresa" label="Empresa" {...alvo('empresa')} obrigatorio erro={erros.empresa}>
            {(props) => (
              <Input
                {...props}
                value={campos.empresa}
                onChange={(e) => alterar('empresa', e.target.value)}
              />
            )}
          </Campo>

          <div className="grid grid-cols-2 gap-3">
            <Campo id="cargo" label="Cargo" {...alvo('cargo')}>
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
            <Campo id="cidade" label="Cidade" {...alvo('cidade')}>
              {(props) => (
                <Input
                  {...props}
                  value={campos.cidade}
                  onChange={(e) => alterar('cidade', e.target.value)}
                />
              )}
            </Campo>
            <Campo id="estado" label="Estado" {...alvo('estado')}>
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

          <Campo id="pais" label="País" {...alvo('pais')}>
            {(props) => (
              <Input
                {...props}
                value={campos.pais}
                onChange={(e) => alterar('pais', e.target.value)}
                placeholder="Ex.: Brasil"
              />
            )}
          </Campo>


          <Campo id="descricao" label="Descrição" {...alvo('descricao')}>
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
  erro?: string
  /** Campo de texto que pode receber a seleção da página */
  campo?: CampoTexto
  /** É o campo que recebe a seleção agora */
  ativo?: boolean
  children: (props: {
    id: string
    'aria-invalid'?: boolean
    'aria-describedby'?: string
    'aria-required'?: boolean
  }) => ReactNode
}

/** Rótulo + controle + mensagem de erro, com os atributos de acessibilidade ligados */
function Campo({ id, label, obrigatorio, erro, campo, ativo, children }: CampoProps) {
  const prefixo = useId()
  const controleId = `${prefixo}-${id}`
  const erroId = `${controleId}-erro`

  return (
    <div
      data-campo={campo}
      className={cn(
        'space-y-2',
        // Destaque do campo de destino, igual ao do foco
        ativo &&
          '[&>[data-slot=input]]:border-ring [&>[data-slot=input]]:ring-[3px] [&>[data-slot=input]]:ring-ring/50 [&>[data-slot=textarea]]:border-ring [&>[data-slot=textarea]]:ring-[3px] [&>[data-slot=textarea]]:ring-ring/50'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={controleId}>
          {label}
          {obrigatorio && (
            <span className="text-muted-foreground" aria-hidden="true">
              *
            </span>
          )}
        </Label>
        {ativo && (
          <span className="animate-aparecer truncate text-xs text-primary" role="status">
            Selecione o texto na página
          </span>
        )}
      </div>
      {children({
        id: controleId,
        'aria-invalid': erro ? true : undefined,
        'aria-describedby': erro ? erroId : undefined,
        'aria-required': obrigatorio || undefined
      })}
      {erro && (
        <p id={erroId} className="animate-aparecer text-xs text-destructive">
          {erro}
        </p>
      )}
    </div>
  )
}
