import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AvisoDesfazer } from '@/components/vagas/aviso-desfazer'
import { VagaLinha } from '@/components/vagas/vaga-linha'
import { abrirNoSite, VagaPainel } from '@/components/vagas/vaga-painel'
import { useAtalhos } from '@/hooks/use-atalhos'
import { useSelecao } from '@/hooks/use-selecao'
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

const PAGE_SIZE = 20
/** Tempo para desfazer o pulo de uma vaga */
const TEMPO_DESFAZER = 8000

interface VagasProps {
  onAbrirNavegador: () => void
}

export default function Vagas({ onAbrirNavegador }: VagasProps) {
  const [page, setPage] = useState(1)
  const [dados, setDados] = useState<PaginaVagas | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [interesses, setInteresses] = useState<Set<string>>(new Set())
  const [salvando, setSalvando] = useState(false)
  const [pulando, setPulando] = useState(false)
  const [ultimaPulada, setUltimaPulada] = useState<Vaga | null>(null)
  const [versao, setVersao] = useState(0) // incrementar recarrega a lista
  const avisoTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const itens = carregando ? undefined : dados?.items
  const { selecionada, indice, selecionar, irPara, selecionarPosicaoNaProxima } =
    useSelecao(itens)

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

  function trocarPagina(destino: number, posicao: 'primeira' | 'ultima' = 'primeira') {
    if (destino < 1 || destino > totalPaginas || destino === page) return
    selecionarPosicaoNaProxima(posicao === 'primeira' ? 0 : Number.MAX_SAFE_INTEGER)
    setPage(destino)
  }

  // J/K passam para a página seguinte/anterior quando chegam ao fim/início da lista
  function mover(delta: 1 | -1) {
    if (irPara(indice + delta)) return
    if (delta === 1) trocarPagina(page + 1, 'primeira')
    else trocarPagina(page - 1, 'ultima')
  }

  async function alternarInteresse() {
    if (!selecionada || salvando) return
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
    if (!selecionada || pulando || interesses.has(selecionada.id)) return
    const vaga = selecionada
    setPulando(true)
    try {
      await pularVaga(vaga.id)
      setVersao((v) => v + 1) // a próxima vaga ocupa a posição da pulada
      setUltimaPulada(vaga)
      clearTimeout(avisoTimer.current)
      avisoTimer.current = setTimeout(() => setUltimaPulada(null), TEMPO_DESFAZER)
    } finally {
      setPulando(false)
    }
  }

  async function desfazerPulo() {
    if (!ultimaPulada) return
    const vaga = ultimaPulada
    clearTimeout(avisoTimer.current)
    await desfazerPularVaga(vaga.id)
    setUltimaPulada(null)
    selecionar(vaga) // volta a selecionar a vaga recuperada
    setVersao((v) => v + 1)
  }

  useAtalhos({
    j: () => mover(1),
    arrowdown: () => mover(1),
    k: () => mover(-1),
    arrowup: () => mover(-1),
    i: alternarInteresse,
    p: pular,
    z: desfazerPulo,
    o: () => selecionada && abrirNoSite(selecionada)
  })

  return (
    <div className="flex min-h-0 flex-1">
      <section
        aria-label="Lista de vagas"
        className="relative flex w-[22rem] shrink-0 flex-col border-r xl:w-[26rem]"
      >
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b pr-2 pl-4">
          <p className="text-sm">
            {carregando ? (
              <span className="text-muted-foreground">Carregando...</span>
            ) : (
              <>
                <span className="font-mono tabular-nums">{total}</span>{' '}
                <span className="text-muted-foreground">
                  {total === 1 ? 'vaga nova' : 'vagas novas'}
                </span>
              </>
            )}
          </p>
          <Button variant="ghost" size="sm" onClick={onAbrirNavegador}>
            <Plus />
            Adicionar vaga
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {carregando ? (
            <ul aria-busy="true" aria-label="Carregando vagas" className="divide-y">
              {Array.from({ length: 6 }).map((_, i) => (
                <li key={i} className="space-y-2 px-4 py-3.5">
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </li>
              ))}
            </ul>
          ) : itens && itens.length > 0 ? (
            <ul className="divide-y pb-16">
              {itens.map((vaga) => (
                <li key={vaga.id}>
                  <VagaLinha
                    vaga={vaga}
                    ativa={selecionada?.id === vaga.id}
                    interessado={interesses.has(vaga.id)}
                    onClick={() => selecionar(vaga)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-1 px-4 py-8 text-sm">
              <p className="font-medium">Nenhuma vaga nova</p>
              <p className="text-muted-foreground">
                Quando as integrações trouxerem vagas, elas aparecem aqui. Achou uma em outro
                site? Use “Adicionar vaga”.
              </p>
            </div>
          )}
        </div>

        {!carregando && total > PAGE_SIZE && (
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-t pr-2 pl-4">
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {inicio}–{fim} de {total}
            </p>
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Página anterior"
                disabled={page === 1}
                onClick={() => trocarPagina(page - 1)}
              >
                <ChevronLeft />
              </Button>
              <span className="px-1 font-mono text-xs text-muted-foreground tabular-nums">
                {page}/{totalPaginas}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Próxima página"
                disabled={page === totalPaginas}
                onClick={() => trocarPagina(page + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        )}

        {ultimaPulada && (
          <AvisoDesfazer key={ultimaPulada.id} duracao={TEMPO_DESFAZER} onDesfazer={desfazerPulo}>
            <span className="text-muted-foreground">Pulada:</span> {ultimaPulada.titulo}
          </AvisoDesfazer>
        )}
      </section>

      <VagaPainel
        vaga={selecionada}
        interessado={!!selecionada && interesses.has(selecionada.id)}
        salvando={salvando}
        onToggleInteresse={alternarInteresse}
        pulando={pulando}
        onPular={pular}
        vazio={
          !carregando &&
          total === 0 && (
            <div className="max-w-sm space-y-3 text-sm">
              <p className="font-medium">Sua bancada está vazia</p>
              <p className="text-muted-foreground">
                As vagas das integrações chegam nesta lista. Enquanto isso, abra o navegador
                integrado, encontre uma vaga em qualquer site e salve com o texto da própria
                página.
              </p>
              <Button variant="outline" size="sm" onClick={onAbrirNavegador}>
                Abrir o navegador integrado
              </Button>
            </div>
          )
        }
      />
    </div>
  )
}
