import { useEffect, useRef, useState } from 'react'
import { Bookmark, Globe, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { VagaCard } from '@/components/vagas/vaga-card'
import { VagaDetalhes } from '@/components/vagas/vaga-detalhes'
import {
  listarSelecionadas,
  registrarInteresse,
  removerInteresse,
  type Vaga
} from '@/services/vagas'

interface SelecionadasProps {
  onAbrirNavegador: () => void
}

export default function Selecionadas({ onAbrirNavegador }: SelecionadasProps) {
  const [vagas, setVagas] = useState<Vaga[]>()
  const [selecionada, setSelecionada] = useState<Vaga | null>(null)
  const [detalhesAberto, setDetalhesAberto] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [ultimaRemovida, setUltimaRemovida] = useState<Vaga | null>(null)
  const avisoTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function recarregar() {
    return listarSelecionadas().then(setVagas)
  }

  useEffect(() => {
    recarregar()
    return () => clearTimeout(avisoTimer.current)
  }, [])

  function abrirVaga(vaga: Vaga) {
    setSelecionada(vaga)
    setDetalhesAberto(true)
  }

  // Aqui toda vaga é de interesse: o botão do painel remove a vaga das Selecionadas
  async function removerSelecionada() {
    if (!selecionada) return
    const vaga = selecionada
    setSalvando(true)
    try {
      await removerInteresse(vaga.id)
      setDetalhesAberto(false)
      setVagas((atual) => atual?.filter((item) => item.id !== vaga.id))
      setUltimaRemovida(vaga)
      clearTimeout(avisoTimer.current)
      avisoTimer.current = setTimeout(() => setUltimaRemovida(null), 8000)
    } finally {
      setSalvando(false)
    }
  }

  async function desfazerRemocao() {
    if (!ultimaRemovida) return
    clearTimeout(avisoTimer.current)
    await registrarInteresse(ultimaRemovida.id)
    setUltimaRemovida(null)
    await recarregar()
  }

  const total = vagas?.length ?? 0

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {vagas === undefined
            ? 'Carregando vagas...'
            : `${total} ${total === 1 ? 'vaga selecionada' : 'vagas selecionadas'} · mais recentes primeiro`}
        </p>
        <Button variant="outline" size="sm" onClick={onAbrirNavegador}>
          <Globe />
          Adicionar pelo navegador
        </Button>
      </div>

      {ultimaRemovida && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-lg border bg-muted/40 py-1.5 pr-1.5 pl-4 text-sm"
        >
          <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
            <Undo2 className="size-4 shrink-0" />
            <span className="truncate">
              Removida das selecionadas:{' '}
              <span className="text-foreground">{ultimaRemovida.titulo}</span>
            </span>
          </span>
          <Button variant="ghost" size="sm" onClick={desfazerRemocao}>
            Desfazer
          </Button>
        </div>
      )}

      {vagas === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-xl border p-5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : vagas.length > 0 ? (
        <ul className="space-y-3">
          {vagas.map((vaga) => (
            <li key={vaga.id}>
              <VagaCard
                vaga={vaga}
                ativa={detalhesAberto && selecionada?.id === vaga.id}
                onClick={() => abrirVaga(vaga)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <Bookmark className="size-5 text-muted-foreground" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Nenhuma vaga selecionada</p>
            <p className="text-sm text-muted-foreground">
              Marque interesse em uma vaga ou salve uma pelo navegador integrado.
            </p>
          </div>
        </div>
      )}

      <VagaDetalhes
        vaga={selecionada}
        open={detalhesAberto}
        onOpenChange={setDetalhesAberto}
        interessado
        salvando={salvando}
        onToggleInteresse={removerSelecionada}
        // "Pular vaga" só aparece para vagas sem interesse, o que não acontece nesta tela
        pulando={false}
        onPular={() => {}}
      />
    </div>
  )
}
