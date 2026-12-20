import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Ellipsis, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AvisoDesfazer } from '@/components/vagas/aviso-desfazer'
import { DialogoEditarVaga } from '@/components/vagas/dialogo-editar-vaga'
import { DialogoExcluirVaga } from '@/components/vagas/dialogo-excluir-vaga'
import { VagaLinha } from '@/components/vagas/vaga-linha'
import { VagaPainel } from '@/components/vagas/vaga-painel'
import { chaveGeracao, useGeracoes } from '@/hooks/use-geracoes'
import { useSelecao } from '@/hooks/use-selecao'
import { aoConcluirAdaptacao, contarAdaptacoes } from '@/services/adaptacoes'
import { contarCartas } from '@/services/cartas'
import { PERIODO_CADASTRO_LABEL } from '@/lib/format'
import {
  desfazerPularVaga,
  listarInteresses,
  pularVaga,
  listarVagas,
  registrarInteresse,
  removerInteresse,
  type PaginaVagas,
  type PeriodoCadastro,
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
  const [periodo, setPeriodo] = useState<PeriodoCadastro>('todas')
  const periodoCarregado = useRef<PeriodoCadastro>(periodo) // período da lista em `dados`
  const [dados, setDados] = useState<PaginaVagas | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [interesses, setInteresses] = useState<Set<string>>(new Set())
  const [salvando, setSalvando] = useState(false)
  const [pulando, setPulando] = useState(false)
  const [ultimaPulada, setUltimaPulada] = useState<Vaga | null>(null)
  const [versao, setVersao] = useState(0) // incrementar recarrega a lista
  const avisoTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Versões de currículo adaptado e de carta de cada vaga (o diálogo de excluir diz o que sai junto)
  const [versoes, setVersoes] = useState<Record<string, number>>({})
  const [cartas, setCartas] = useState<Record<string, number>>({})
  const [edicaoAberta, setEdicaoAberta] = useState(false)
  const [exclusaoAberta, setExclusaoAberta] = useState(false)
  const geracoes = useGeracoes()

  const itens = carregando ? undefined : dados?.items
  const { selecionada, selecionar, selecionarPosicaoNaProxima } =
    useSelecao(itens)

  useEffect(() => {
    listarInteresses().then((ids) => setInteresses(new Set(ids)))
    const contar = () => {
      contarAdaptacoes().then(setVersoes)
      contarCartas().then(setCartas)
    }
    contar()
    return aoConcluirAdaptacao(contar)
  }, [])

  useEffect(() => {
    let ativo = true
    // Só mostra o carregamento ao trocar de página ou de período; recargas (pular/desfazer)
    // são silenciosas
    if (!dados || dados.page !== page || periodoCarregado.current !== periodo) setCarregando(true)
    listarVagas(page, PAGE_SIZE, periodo).then((resultado) => {
      if (!ativo) return
      // Se a página ficou vazia (ex.: pulou a última vaga dela), volta uma página
      if (resultado.items.length === 0 && page > 1) {
        setPage(page - 1)
        return
      }
      periodoCarregado.current = periodo
      setDados(resultado)
      setCarregando(false)
    })
    return () => {
      ativo = false
    }
  }, [page, periodo, versao])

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

  function trocarPeriodo(novo: PeriodoCadastro) {
    if (novo === periodo) return
    selecionarPosicaoNaProxima(0)
    setPage(1)
    setPeriodo(novo)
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

  // Currículo ou carta em geração: a vaga não pode ser editada nem excluída até terminar
  const ocupada =
    selecionada !== null &&
    (['curriculo', 'carta'] as const).some(
      (tipo) => geracoes.get(chaveGeracao(selecionada.id, tipo))?.status === 'gerando'
    )

  function aoEditar(vaga: Vaga) {
    setDados((atual) =>
      atual && { ...atual, items: atual.items.map((item) => (item.id === vaga.id ? vaga : item)) }
    )
  }

  // Recarrega a página: a próxima vaga ocupa a posição da excluída (useSelecao)
  function aoExcluir(vaga: Vaga) {
    setInteresses((atual) => {
      const next = new Set(atual)
      next.delete(vaga.id)
      return next
    })
    if (ultimaPulada?.id === vaga.id) setUltimaPulada(null)
    setVersao((v) => v + 1)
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
                  {total === 1 ? 'vaga' : 'vagas'}
                </span>
              </>
            )}
          </p>
          <div className="flex items-center gap-1">
            <Select
              value={periodo}
              onValueChange={(valor) => trocarPeriodo(valor as PeriodoCadastro)}
            >
              <SelectTrigger size="sm" aria-label="Filtrar por data de cadastro">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PERIODO_CADASTRO_LABEL) as PeriodoCadastro[]).map((opcao) => (
                  <SelectItem key={opcao} value={opcao}>
                    {PERIODO_CADASTRO_LABEL[opcao]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Adicionar vaga"
                  onClick={onAbrirNavegador}
                >
                  <Plus />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Adicionar vaga</TooltipContent>
            </Tooltip>
          </div>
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
          ) : periodo !== 'todas' ? (
            <div className="space-y-3 px-4 py-8 text-sm">
              <p className="font-medium">Nenhuma vaga cadastrada neste período</p>
              <Button variant="outline" size="sm" onClick={() => trocarPeriodo('todas')}>
                Mostrar todas
              </Button>
            </div>
          ) : (
            <div className="space-y-1 px-4 py-8 text-sm">
              <p className="font-medium">Nenhuma vaga salva</p>
              <p className="text-muted-foreground">
                Use o botão + para salvar uma vaga pelo navegador integrado.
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
        menu={
          selecionada && (
            // modal={false}: o menu abre um diálogo, que cuida do foco e do bloqueio da tela
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Mais ações da vaga">
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled={ocupada} onSelect={() => setEdicaoAberta(true)}>
                  <Pencil />
                  Editar vaga
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  disabled={ocupada}
                  onSelect={() => setExclusaoAberta(true)}
                >
                  <Trash2 />
                  Excluir vaga
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        }
        vazio={
          carregando || total > 0 ? false : periodo !== 'todas' ? (
            // A lista já diz que o período está vazio e tem o botão "Mostrar todas"
            <p className="max-w-sm text-sm text-muted-foreground">
              Escolha outro período na lista para ver as vagas.
            </p>
          ) : (
            <div className="max-w-sm space-y-3 text-sm">
              <p className="font-medium">Sua bancada está vazia</p>
              <p className="text-muted-foreground">
                Abra o navegador integrado, encontre uma vaga em qualquer site e salve com o
                texto da própria página. Ela aparece nesta lista.
              </p>
              <Button variant="outline" size="sm" onClick={onAbrirNavegador}>
                Abrir o navegador integrado
              </Button>
            </div>
          )
        }
      />

      {selecionada && (
        <>
          <DialogoEditarVaga
            vaga={selecionada}
            open={edicaoAberta}
            onOpenChange={setEdicaoAberta}
            adaptada={(versoes[selecionada.id] ?? 0) > 0}
            onSalva={aoEditar}
          />
          <DialogoExcluirVaga
            vaga={selecionada}
            open={exclusaoAberta}
            onOpenChange={setExclusaoAberta}
            versoes={versoes[selecionada.id] ?? 0}
            cartas={cartas[selecionada.id] ?? 0}
            onExcluida={aoExcluir}
          />
        </>
      )}
    </div>
  )
}
