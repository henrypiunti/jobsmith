import { useCallback, useEffect, useState } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent
} from '@dnd-kit/core'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { FolderOpen, GripVertical, Loader2, Trash2, Upload } from 'lucide-react'
import { Secao } from '@/components/secao'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  abrirPastaCurriculos,
  importarCurriculos,
  listarCurriculos,
  obterPastaCurriculos,
  removerCurriculo,
  reordenarCurriculos,
  type Curriculo
} from '@/services/curriculos'

export function Curriculos() {
  const [curriculos, setCurriculos] = useState<Curriculo[]>()
  const [pasta, setPasta] = useState('')
  const [importando, setImportando] = useState(false)
  const [erro, setErro] = useState<string>()

  const recarregar = useCallback(() => {
    listarCurriculos()
      .then(setCurriculos)
      .catch(() => setErro('Não foi possível ler a pasta de currículos.'))
  }, [])

  useEffect(() => {
    obterPastaCurriculos().then(setPasta)
    recarregar()
    // Arquivos podem ser colocados ou apagados direto na pasta: relê ao voltar para o app
    window.addEventListener('focus', recarregar)
    return () => window.removeEventListener('focus', recarregar)
  }, [recarregar])

  // Executa uma alteração que devolve a lista atualizada; se falhar, relê a pasta
  async function alterar(acao: () => Promise<Curriculo[]>, mensagemErro: string) {
    setErro(undefined)
    try {
      setCurriculos(await acao())
    } catch {
      setErro(mensagemErro)
      recarregar()
    }
  }

  async function importar() {
    setImportando(true)
    await alterar(importarCurriculos, 'Não foi possível importar os arquivos.')
    setImportando(false)
  }

  function reordenar(nova: Curriculo[]) {
    setCurriculos(nova) // atualiza na hora; o arquivo de ordem é salvo em seguida
    alterar(
      () => reordenarCurriculos(nova.map((curriculo) => curriculo.nome)),
      'Não foi possível salvar a nova ordem.'
    )
  }

  return (
    <Secao
      titulo="Currículos"
      descricao="Arraste para definir a prioridade. O primeiro é o padrão: é dele que saem as skills e as versões adaptadas."
    >
      <div className="flex flex-wrap gap-2">
        <Button onClick={importar} disabled={importando}>
          {importando ? <Loader2 className="animate-spin" /> : <Upload />}
          {importando ? 'Importando...' : 'Importar currículos'}
        </Button>
        <Button variant="outline" onClick={() => abrirPastaCurriculos()}>
          <FolderOpen />
          Abrir pasta
        </Button>
      </div>

      {erro && (
        <p className="animate-aparecer text-sm text-destructive" role="alert">
          {erro}
        </p>
      )}

      {curriculos === undefined ? (
        <div className="divide-y rounded-md border">
          <div className="p-3">
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="p-3">
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
      ) : curriculos.length === 0 ? (
        <div className="rounded-md border border-dashed px-4 py-6 text-sm">
          <p className="font-medium">Nenhum currículo ainda</p>
          <p className="text-muted-foreground">
            Importe arquivos PDF, DOCX, Markdown ou texto. O original nunca é alterado.
          </p>
        </div>
      ) : (
        <ListaOrdenavel
          curriculos={curriculos}
          onReordenar={reordenar}
          onRemover={(nome) =>
            alterar(
              () => removerCurriculo(nome),
              'Não foi possível mover o arquivo para a lixeira.'
            )
          }
        />
      )}

      {pasta && (
        <p className="text-xs text-muted-foreground">
          Os arquivos ficam em <span className="font-mono">{pasta}</span>
        </p>
      )}
    </Secao>
  )
}

interface ListaOrdenavelProps {
  curriculos: Curriculo[]
  onReordenar: (nova: Curriculo[]) => void
  onRemover: (nome: string) => void
}

function ListaOrdenavel({ curriculos, onReordenar, onRemover }: ListaOrdenavelProps) {
  const sensores = useSensors(
    // Só começa a arrastar depois de mover 4px, para não atrapalhar cliques
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const posicao = (id: string | number) =>
    curriculos.findIndex((curriculo) => curriculo.nome === id) + 1

  // Mensagens lidas por leitores de tela, em português
  const anuncios: Announcements = {
    onDragStart: ({ active }) => `Pegou ${active.id}, na posição ${posicao(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${active.id} foi para a posição ${posicao(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${active.id} solto na posição ${posicao(over.id)}.` : `${active.id} solto.`,
    onDragCancel: ({ active }) => `Movimento cancelado. ${active.id} voltou para o lugar.`
  }

  function aoSoltar({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const de = posicao(active.id) - 1
    const para = posicao(over.id) - 1
    onReordenar(arrayMove(curriculos, de, para))
  }

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={aoSoltar}
      accessibility={{
        announcements: anuncios,
        screenReaderInstructions: {
          draggable:
            'Para mover, pressione espaço ou enter. Use as setas para cima e para baixo e pressione espaço ou enter de novo para soltar, ou esc para cancelar.'
        }
      }}
    >
      <SortableContext
        items={curriculos.map((curriculo) => curriculo.nome)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="divide-y rounded-md border bg-card">
          {curriculos.map((curriculo, indice) => (
            <ItemCurriculo
              key={curriculo.nome}
              curriculo={curriculo}
              padrao={indice === 0}
              onRemover={() => onRemover(curriculo.nome)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

const formatoData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

interface ItemCurriculoProps {
  curriculo: Curriculo
  padrao: boolean
  onRemover: () => void
}

function ItemCurriculo({ curriculo, padrao, onRemover }: ItemCurriculoProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: curriculo.nome })

  const extensao = curriculo.nome.split('.').pop()?.toUpperCase()

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'relative flex items-center gap-2 bg-card py-2 pr-2 pl-1',
        // Arrastando: a linha "levanta" (scale soma ao transform do dnd-kit sem brigar)
        'transition-[scale,box-shadow] duration-150 ease-out',
        isDragging && 'z-10 scale-[1.01] rounded-md shadow-sm ring-1 ring-border'
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
        aria-label={`Arrastar ${curriculo.nome} para reordenar`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{curriculo.nome}</p>
          {padrao && (
            <Badge variant="outline" className="animate-destacar border-primary/40 text-primary">
              Padrão
            </Badge>
          )}
        </div>
        <p className="font-mono text-[11px] text-muted-foreground">
          {extensao} · {formatarTamanho(curriculo.tamanho)} · alterado em{' '}
          {formatoData.format(curriculo.modificadoEm)}
        </p>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground"
        onClick={onRemover}
        aria-label={`Mover ${curriculo.nome} para a lixeira`}
      >
        <Trash2 className="size-4" />
      </Button>
    </li>
  )
}
