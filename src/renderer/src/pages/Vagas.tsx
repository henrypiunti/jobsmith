import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Briefcase, EyeOff, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious
} from '@/components/ui/pagination'
import { VagaCard } from '@/components/vagas/vaga-card'
import { VagaDetalhes } from '@/components/vagas/vaga-detalhes'
import { cn } from '@/lib/utils'
import {
  desfazerPularVaga,
  listarInteresses,
  pularVaga,
  listarVagas,
  registrarInteresse,
  removerInteresse,
  type PaginaVagas,
  type Vaga
} from '@/services/vagas'

const PAGE_SIZE = 10

interface VagasProps {
  onAbrirNavegador: () => void
}

export default function Vagas({ onAbrirNavegador }: VagasProps) {
  const [page, setPage] = useState(1)
  const [dados, setDados] = useState<PaginaVagas | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [interesses, setInteresses] = useState<Set<string>>(new Set())
  const [selecionada, setSelecionada] = useState<Vaga | null>(null)
  const [detalhesAberto, setDetalhesAberto] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [pulando, setPulando] = useState(false)
  const [ultimaPulada, setUltimaPulada] = useState<Vaga | null>(null)
  const [versao, setVersao] = useState(0) // incrementar recarrega a lista
  const avisoTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    listarInteresses().then((ids) => setInteresses(new Set(ids)))
  }, [])

  useEffect(() => {
    let ativo = true
    // Só mostra o carregamento ao trocar de página; recargas (pular/desfazer) são silenciosas
    if (!dados || dados.page !== page) setCarregando(true)
    listarVagas(page, PAGE_SIZE).then((resultado) => {
      if (!ativo) return
      // Se a página ficou vazia (ex.: pulou a última vaga dela), volta uma página
      if (resultado.items.length === 0 && page > 1) {
        setPage(page - 1)
        return
      }
      setDados(resultado)
      setCarregando(false)
    })
    return () => {
      ativo = false
    }
  }, [page, versao])

  useEffect(() => () => clearTimeout(avisoTimer.current), [])

  const total = dados?.total ?? 0
  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const inicio = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const fim = Math.min(page * PAGE_SIZE, total)

  function abrirVaga(vaga: Vaga) {
    setSelecionada(vaga)
    setDetalhesAberto(true)
  }

  async function alternarInteresse() {
    if (!selecionada) return
    const id = selecionada.id
    const jaTem = interesses.has(id)
    setSalvando(true)
    try {
      await (jaTem ? removerInteresse(id) : registrarInteresse(id))
      setInteresses((prev) => {
        const next = new Set(prev)
        if (jaTem) next.delete(id)
        else next.add(id)
        return next
      })
    } finally {
      setSalvando(false)
    }
  }

  async function pular() {
    if (!selecionada) return
    const vaga = selecionada
    setPulando(true)
    try {
      await pularVaga(vaga.id)
      setDetalhesAberto(false)
      setVersao((v) => v + 1)
      setUltimaPulada(vaga)
      clearTimeout(avisoTimer.current)
      avisoTimer.current = setTimeout(() => setUltimaPulada(null), 8000)
    } finally {
      setPulando(false)
    }
  }

  async function desfazerPulo() {
    if (!ultimaPulada) return
    clearTimeout(avisoTimer.current)
    await desfazerPularVaga(ultimaPulada.id)
    setUltimaPulada(null)
    setVersao((v) => v + 1)
  }

  function irPara(event: MouseEvent, destino: number) {
    event.preventDefault()
    if (destino >= 1 && destino <= totalPaginas && destino !== page) setPage(destino)
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {carregando
            ? 'Carregando vagas...'
            : `${total} ${total === 1 ? 'vaga encontrada' : 'vagas encontradas'} · mais recentes primeiro`}
        </p>
        <Button variant="outline" size="sm" onClick={onAbrirNavegador}>
          <Globe />
          Abrir navegador integrado
        </Button>
      </div>

      {ultimaPulada && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-lg border bg-muted/40 py-1.5 pr-1.5 pl-4 text-sm"
        >
          <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
            <EyeOff className="size-4 shrink-0" />
            <span className="truncate">
              Vaga pulada: <span className="text-foreground">{ultimaPulada.titulo}</span>
            </span>
          </span>
          <Button variant="ghost" size="sm" onClick={desfazerPulo}>
            Desfazer
          </Button>
        </div>
      )}

      {carregando ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-xl border p-5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : dados && dados.items.length > 0 ? (
        <ul className="space-y-3">
          {dados.items.map((vaga) => (
            <li key={vaga.id}>
              <VagaCard
                vaga={vaga}
                ativa={detalhesAberto && selecionada?.id === vaga.id}
                interessado={interesses.has(vaga.id)}
                onClick={() => abrirVaga(vaga)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <Briefcase className="size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Nenhuma vaga encontrada no momento.</p>
        </div>
      )}

      {!carregando && total > 0 && (
        <div className="flex items-center justify-between gap-4 pt-2">
          <p className="text-sm text-muted-foreground">
            Mostrando {inicio}–{fim} de {total}
          </p>
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => irPara(e, page - 1)}
                  aria-disabled={page === 1}
                  className={cn(page === 1 && 'pointer-events-none opacity-50')}
                />
              </PaginationItem>
              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                <PaginationItem key={n}>
                  <PaginationLink href="#" isActive={n === page} onClick={(e) => irPara(e, n)}>
                    {n}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => irPara(e, page + 1)}
                  aria-disabled={page === totalPaginas}
                  className={cn(page === totalPaginas && 'pointer-events-none opacity-50')}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}

      <VagaDetalhes
        vaga={selecionada}
        open={detalhesAberto}
        onOpenChange={setDetalhesAberto}
        interessado={!!selecionada && interesses.has(selecionada.id)}
        salvando={salvando}
        onToggleInteresse={alternarInteresse}
        pulando={pulando}
        onPular={pular}
      />
    </div>
  )
}
