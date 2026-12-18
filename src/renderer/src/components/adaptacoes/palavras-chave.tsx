import { Check, CircleDashed, Minus } from 'lucide-react'
import type { ComponentType } from 'react'
import { Carregando } from '@/components/adaptacoes/partes-revisao'
import type { Cobertura, EstadoPalavraChave, ItemCobertura } from '@/services/adaptacoes'

interface Grupo {
  estado: EstadoPalavraChave
  titulo: string
  explicacao?: string
  Icone: ComponentType<{ className?: string }>
}

interface PalavrasChaveProps {
  /** undefined enquanto calcula; null se a vaga ainda não tem palavras-chave */
  cobertura: Cobertura | null | undefined
  /** O que é "na fonte" neste texto, ex.: "No original, fora desta versão" */
  tituloNaFonte: string
  explicacaoNaFonte: string
}

/**
 * Cobertura das palavras-chave da vaga num texto (currículo ou carta), calculada pelo app:
 * o percentual (requisitos pesam o dobro) e cada termo com a situação dele.
 */
export function PalavrasChave({ cobertura, tituloNaFonte, explicacaoNaFonte }: PalavrasChaveProps) {
  if (cobertura === undefined) return <Carregando />
  if (cobertura === null) {
    return (
      <p className="px-6 py-5 text-sm text-muted-foreground">
        Esta vaga ainda não tem palavras-chave. Elas são extraídas da vaga na próxima vez que o
        currículo for gerado.
      </p>
    )
  }

  const grupos: Grupo[] = [
    { estado: 'usada', titulo: 'Usadas', Icone: Check },
    { estado: 'na-fonte', titulo: tituloNaFonte, explicacao: explicacaoNaFonte, Icone: CircleDashed },
    {
      estado: 'lacuna',
      titulo: 'Você não mostra ter',
      explicacao: 'A vaga pede, mas o seu currículo não mostra. Só acrescente se for verdade.',
      Icone: Minus
    }
  ]

  return (
    <div>
      <div className="space-y-2 border-b px-6 py-4">
        <p className="flex items-baseline gap-2">
          <span className="font-mono text-2xl font-medium tabular-nums">{cobertura.percentual}%</span>
          <span className="text-sm text-muted-foreground">das palavras-chave da vaga</span>
        </p>
        <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full bg-primary" style={{ width: `${cobertura.percentual}%` }} />
        </div>
        <p className="text-xs text-muted-foreground">
          Usa {cobertura.usadas} de {cobertura.total}
          {cobertura.possiveis < cobertura.total &&
            ` · das que você tem, ${cobertura.usadas} de ${cobertura.possiveis}`}
          . Requisitos pesam o dobro dos diferenciais.
        </p>
      </div>

      {grupos.map(({ estado, titulo, explicacao, Icone }) => {
        const itens = cobertura.itens.filter((item) => item.estado === estado)
        if (itens.length === 0) return null
        return (
          <section key={estado} className="border-b last:border-b-0">
            <h3 className="flex items-baseline justify-between gap-3 px-6 pt-4 pb-1">
              <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                {titulo}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {itens.length}
              </span>
            </h3>
            {explicacao && <p className="px-6 pb-1 text-xs text-muted-foreground">{explicacao}</p>}
            <ul className="pb-2">
              {itens.map((item) => (
                <Termo key={item.termo} item={item} Icone={Icone} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function Termo({
  item,
  Icone
}: {
  item: ItemCobertura
  Icone: ComponentType<{ className?: string }>
}) {
  return (
    <li className="flex items-center gap-3 px-6 py-1.5 text-sm">
      <Icone
        className={
          item.estado === 'usada' ? 'size-3.5 shrink-0' : 'size-3.5 shrink-0 text-muted-foreground'
        }
      />
      <span className={item.estado === 'lacuna' ? 'min-w-0 flex-1 text-muted-foreground' : 'min-w-0 flex-1'}>
        {item.termo}
      </span>
      <span className="font-mono text-[11px] text-muted-foreground">
        {item.obrigatoria ? 'requisito' : 'diferencial'}
      </span>
    </li>
  )
}
