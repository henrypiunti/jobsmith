import { useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AvisoDesfazer } from '@/components/vagas/aviso-desfazer'
import { VagaLinha } from '@/components/vagas/vaga-linha'
import { abrirNoSite, VagaPainel } from '@/components/vagas/vaga-painel'
import { useAtalhos } from '@/hooks/use-atalhos'
import { useSelecao } from '@/hooks/use-selecao'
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
}

export default function Selecionadas({ onAbrirNavegador }: SelecionadasProps) {
  const [vagas, setVagas] = useState<Vaga[]>()
  const [salvando, setSalvando] = useState(false)
  const [ultimaRemovida, setUltimaRemovida] = useState<Vaga | null>(null)
  const avisoTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const { selecionada, indice, selecionar, irPara } = useSelecao(vagas)

  function recarregar() {
    return listarSelecionadas().then(setVagas)
  }

  useEffect(() => {
    recarregar()
    return () => clearTimeout(avisoTimer.current)
  }, [])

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

  useAtalhos({
    j: () => irPara(indice + 1),
    arrowdown: () => irPara(indice + 1),
    k: () => irPara(indice - 1),
    arrowup: () => irPara(indice - 1),
    i: removerSelecionada,
    z: desfazerRemocao,
    o: () => selecionada && abrirNoSite(selecionada)
  })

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
                    onClick={() => selecionar(vaga)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-1 px-4 py-8 text-sm">
              <p className="font-medium">Nenhuma vaga selecionada</p>
              <p className="text-muted-foreground">
                Em Vagas, aperte <span className="font-mono">I</span> numa vaga que interessa.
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
        vazio={
          vagas !== undefined && (
            <p className="max-w-sm text-sm text-muted-foreground">
              As vagas em que você marcar interesse aparecem aqui, prontas para o Claude Code
              adaptar o currículo.
            </p>
          )
        }
      />
    </div>
  )
}
