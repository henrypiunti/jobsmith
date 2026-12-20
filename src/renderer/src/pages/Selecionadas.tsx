import { useEffect, useRef, useState } from 'react'
import { FileText, Loader2, Plus } from 'lucide-react'
import { DialogoAdaptar } from '@/components/adaptacoes/dialogo-adaptar'
import { EstadoGeracao } from '@/components/adaptacoes/estado-geracao'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AvisoDesfazer } from '@/components/vagas/aviso-desfazer'
import { MenuAcoesVaga } from '@/components/vagas/menu-acoes-vaga'
import { VagaLinha } from '@/components/vagas/vaga-linha'
import { abrirNoSite, VagaPainel } from '@/components/vagas/vaga-painel'
import { useContagensPorVaga } from '@/hooks/use-contagens-por-vaga'
import { TEMPO_DESFAZER, useDesfazer } from '@/hooks/use-desfazer'
import { chaveGeracao, estaGerando, useGeracoes } from '@/hooks/use-geracoes'
import { useSelecao } from '@/hooks/use-selecao'
import {
  listarSelecionadas,
  registrarInteresse,
  removerInteresse,
  type Vaga
} from '@/services/vagas'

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
  const removida = useDesfazer<Vaga>(TEMPO_DESFAZER)
  const { versoes, cartas } = useContagensPorVaga()
  const [dialogoAberto, setDialogoAberto] = useState(false)
  const { selecionada, selecionar } = useSelecao(vagas)
  const geracoes = useGeracoes()

  function recarregar() {
    return listarSelecionadas().then(setVagas)
  }

  useEffect(() => {
    recarregar()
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
  const ocupada = selecionada !== null && estaGerando(geracoes, selecionada.id)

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
      removida.mostrar(vaga)
    } finally {
      setSalvando(false)
    }
  }

  async function desfazerRemocao() {
    if (!removida.item) return
    const vaga = removida.item
    await registrarInteresse(vaga.id)
    removida.limpar()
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
                    gerando={estaGerando(geracoes, vaga.id)}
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

        {removida.item && (
          <AvisoDesfazer
            key={removida.item.id}
            duracao={TEMPO_DESFAZER}
            onDesfazer={desfazerRemocao}
          >
            <span className="text-muted-foreground">Removida:</span> {removida.item.titulo}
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
            <MenuAcoesVaga
              vaga={selecionada}
              ocupada={ocupada}
              versoes={versoesSelecionada}
              cartas={cartas[selecionada.id] ?? 0}
              onEditada={aoEditar}
              onExcluida={aoExcluir}
            />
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
    </div>
  )
}
