import { useEffect, useRef, useState } from 'react'
import { Ellipsis, FileText, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { DialogoAdaptar } from '@/components/adaptacoes/dialogo-adaptar'
import { EstadoGeracao } from '@/components/adaptacoes/estado-geracao'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { AvisoDesfazer } from '@/components/vagas/aviso-desfazer'
import { DialogoEditarVaga } from '@/components/vagas/dialogo-editar-vaga'
import { DialogoExcluirVaga } from '@/components/vagas/dialogo-excluir-vaga'
import { VagaLinha } from '@/components/vagas/vaga-linha'
import { abrirNoSite, VagaPainel } from '@/components/vagas/vaga-painel'
import { chaveGeracao, useGeracoes } from '@/hooks/use-geracoes'
import { useSelecao } from '@/hooks/use-selecao'
import { aoConcluirAdaptacao, contarAdaptacoes } from '@/services/adaptacoes'
import { contarCartas } from '@/services/cartas'
import {
  listarSelecionadas,
  registrarInteresse,
  removerInteresse,
  type Vaga
} from '@/services/vagas'

/** Tempo para desfazer a remoção de uma vaga */
const TEMPO_DESFAZER = 8000

interface SelecionadasProps {
  onAbrirNavegador: () => void
  /** Abre a revisão do currículo adaptado da vaga */
  onAbrirAdaptacao: (vaga: Vaga) => void
  onIrParaPerfil: () => void
  /** Vaga que já começa selecionada (ex.: ao voltar da revisão) */
  vagaInicialId?: string | null
}

export default function Selecionadas({
  onAbrirNavegador,
  onAbrirAdaptacao,
  onIrParaPerfil,
  vagaInicialId
}: SelecionadasProps) {
  const [vagas, setVagas] = useState<Vaga[]>()
  const [salvando, setSalvando] = useState(false)
  const [ultimaRemovida, setUltimaRemovida] = useState<Vaga | null>(null)
  // Quantas versões de currículo adaptado cada vaga tem
  const [versoes, setVersoes] = useState<Record<string, number>>({})
  // Quantas versões de carta de apresentação cada vaga tem
  const [cartas, setCartas] = useState<Record<string, number>>({})
  const [dialogoAberto, setDialogoAberto] = useState(false)
  const [edicaoAberta, setEdicaoAberta] = useState(false)
  const [exclusaoAberta, setExclusaoAberta] = useState(false)
  const avisoTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const { selecionada, selecionar } = useSelecao(vagas)
  const geracoes = useGeracoes()

  function recarregar() {
    return listarSelecionadas().then(setVagas)
  }

  useEffect(() => {
    recarregar()
    const contar = () => {
      contarAdaptacoes().then(setVersoes)
      contarCartas().then(setCartas)
    }
    contar()
    // Uma geração terminou (desta ou de outra vaga): atualiza as marcas da lista
    const cancelar = aoConcluirAdaptacao(contar)
    return () => {
      clearTimeout(avisoTimer.current)
      cancelar()
    }
  }, [])

  // Começa na vaga pedida, quando ela está na lista
  const inicialAplicada = useRef(false)
  useEffect(() => {
    if (inicialAplicada.current || !vagas) return
    inicialAplicada.current = true
    const inicial = vagas.find((vaga) => vaga.id === vagaInicialId)
    if (inicial) selecionar(inicial)
  }, [vagas, vagaInicialId])

  const geracao = selecionada
    ? geracoes.get(chaveGeracao(selecionada.id, 'curriculo'))
    : undefined
  const gerando = geracao?.status === 'gerando'
  const versoesSelecionada = selecionada ? (versoes[selecionada.id] ?? 0) : 0
  // Currículo ou carta em geração: a vaga não pode ser editada nem excluída até terminar
  const ocupada =
    selecionada !== null &&
    (['curriculo', 'carta'] as const).some(
      (tipo) => geracoes.get(chaveGeracao(selecionada.id, tipo))?.status === 'gerando'
    )

  /** Com currículo adaptado, abre a revisão; sem, pede a adaptação */
  function adaptar() {
    if (!selecionada || gerando) return
    if (versoesSelecionada > 0) onAbrirAdaptacao(selecionada)
    else setDialogoAberto(true)
  }

  // Aqui toda vaga é de interesse: a ação do painel tira a vaga das Selecionadas
  async function removerSelecionada() {
    if (!selecionada || salvando) return
    const vaga = selecionada
    setSalvando(true)
    try {
      await removerInteresse(vaga.id)
      setVagas((atual) => atual?.filter((item) => item.id !== vaga.id))
      setUltimaRemovida(vaga)
      clearTimeout(avisoTimer.current)
      avisoTimer.current = setTimeout(() => setUltimaRemovida(null), TEMPO_DESFAZER)
    } finally {
      setSalvando(false)
    }
  }

  async function desfazerRemocao() {
    if (!ultimaRemovida) return
    const vaga = ultimaRemovida
    clearTimeout(avisoTimer.current)
    await registrarInteresse(vaga.id)
    setUltimaRemovida(null)
    selecionar(vaga)
    await recarregar()
  }

  function aoEditar(vaga: Vaga) {
    setVagas((atual) => atual?.map((item) => (item.id === vaga.id ? vaga : item)))
  }

  // A seleção fica na mesma posição: a próxima vaga ocupa o lugar da excluída (useSelecao)
  function aoExcluir(vaga: Vaga) {
    setVagas((atual) => atual?.filter((item) => item.id !== vaga.id))
  }

  const total = vagas?.length ?? 0

  return (
    <div className="flex min-h-0 flex-1">
      <section
        aria-label="Vagas selecionadas"
        className="relative flex w-[22rem] shrink-0 flex-col border-r xl:w-[26rem]"
      >
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b pr-2 pl-4">
          <p className="text-sm">
            {vagas === undefined ? (
              <span className="text-muted-foreground">Carregando...</span>
            ) : (
              <>
                <span className="font-mono tabular-nums">{total}</span>{' '}
                <span className="text-muted-foreground">
                  {total === 1 ? 'selecionada' : 'selecionadas'}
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
          {vagas === undefined ? (
            <ul aria-busy="true" aria-label="Carregando vagas" className="divide-y">
              {Array.from({ length: 4 }).map((_, i) => (
                <li key={i} className="space-y-2 px-4 py-3.5">
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </li>
              ))}
            </ul>
          ) : vagas.length > 0 ? (
            <ul className="divide-y pb-16">
              {vagas.map((vaga) => (
                <li key={vaga.id}>
                  <VagaLinha
                    vaga={vaga}
                    ativa={selecionada?.id === vaga.id}
                    adaptada={(versoes[vaga.id] ?? 0) > 0}
                    comCarta={(cartas[vaga.id] ?? 0) > 0}
                    gerando={(['curriculo', 'carta'] as const).some(
                      (tipo) => geracoes.get(chaveGeracao(vaga.id, tipo))?.status === 'gerando'
                    )}
                    onClick={() => selecionar(vaga)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-1 px-4 py-8 text-sm">
              <p className="font-medium">Nenhuma vaga selecionada</p>
              <p className="text-muted-foreground">
                Em Vagas, marque interesse nas vagas que valem a pena.
                Ou salve uma pelo navegador integrado.
              </p>
            </div>
          )}
        </div>

        {ultimaRemovida && (
          <AvisoDesfazer
            key={ultimaRemovida.id}
            duracao={TEMPO_DESFAZER}
            onDesfazer={desfazerRemocao}
          >
            <span className="text-muted-foreground">Removida:</span> {ultimaRemovida.titulo}
          </AvisoDesfazer>
        )}
      </section>

      <VagaPainel
        vaga={selecionada}
        interessado
        salvando={salvando}
        onToggleInteresse={removerSelecionada}
        acoes={
          <Button disabled={gerando} onClick={adaptar}>
            {gerando ? <Loader2 className="animate-spin" /> : <FileText />}
            {gerando
              ? 'Adaptando...'
              : versoesSelecionada > 0
                ? 'Ver currículo adaptado'
                : 'Adaptar currículo'}
          </Button>
        }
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
        aviso={
          geracao && <EstadoGeracao geracao={geracao} onTentarDeNovo={() => setDialogoAberto(true)} />
        }
        vazio={
          vagas !== undefined && (
            <p className="max-w-sm text-sm text-muted-foreground">
              As vagas em que você marcar interesse aparecem aqui. Em cada uma, o Claude Code
              adapta o seu currículo.
            </p>
          )
        }
      />

      {selecionada && (
        <DialogoAdaptar
          vaga={selecionada}
          open={dialogoAberto}
          onOpenChange={setDialogoAberto}
          onIrParaPerfil={onIrParaPerfil}
        />
      )}

      {selecionada && (
        <>
          <DialogoEditarVaga
            vaga={selecionada}
            open={edicaoAberta}
            onOpenChange={setEdicaoAberta}
            adaptada={versoesSelecionada > 0}
            onSalva={aoEditar}
          />
          <DialogoExcluirVaga
            vaga={selecionada}
            open={exclusaoAberta}
            onOpenChange={setExclusaoAberta}
            versoes={versoesSelecionada}
            cartas={cartas[selecionada.id] ?? 0}
            onExcluida={aoExcluir}
          />
        </>
      )}
    </div>
  )
}
