// Partes comuns às revisões do currículo adaptado e da carta de apresentação: abas, listas,
// carregamento, o editor com prévia, a faixa do PDF exportado e os ganchos de texto editável
// (salva sozinho) e de cobertura das palavras-chave.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  abrirPdf,
  calcularCobertura,
  previaDocumento,
  type Cobertura,
  type ConferenciaPdf,
  type TipoGeracao
} from '@/services/adaptacoes'

/** Espera depois da última tecla para gravar o texto editado */
const ESPERA_SALVAR = 600
/** Espera depois da última tecla para recalcular a cobertura das palavras-chave */
const ESPERA_COBERTURA = 300

export const dataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit'
})

export type EstadoSalvar = 'salvo' | 'pendente' | 'salvando' | 'erro'

export const ROTULO_SALVAR: Record<EstadoSalvar, string> = {
  salvo: 'salvo',
  pendente: 'editando',
  salvando: 'salvando...',
  erro: 'não foi possível salvar'
}

/**
 * Texto de uma versão aberta, que salva sozinho pouco depois de cada edição, ao trocar de
 * versão (carregar) e ao sair da tela.
 */
export function useTextoEditavel(gravar: (id: number, texto: string) => Promise<void>) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<EstadoSalvar>('salvo')
  const idAtual = useRef<number | null>(null)
  const pendente = useRef<{ id: number; texto: string } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const gravarAtual = useRef(gravar)
  gravarAtual.current = gravar

  async function gravarPendente() {
    clearTimeout(timer.current)
    const alteracao = pendente.current
    if (!alteracao) return
    pendente.current = null
    setEstado('salvando')
    try {
      await gravarAtual.current(alteracao.id, alteracao.texto)
      setEstado((atual) => (atual === 'salvando' ? 'salvo' : atual))
    } catch {
      setEstado('erro')
    }
  }

  // Ao sair da tela, grava o que ficou pendente
  useEffect(() => () => void gravarPendente(), [])

  return {
    texto,
    estado,
    gravarPendente,
    /** Mostra o texto de outra versão (grava antes o que estava pendente) */
    carregar(id: number, novo: string) {
      void gravarPendente()
      idAtual.current = id
      setTexto(novo)
      setEstado('salvo')
    },
    editar(novo: string) {
      if (idAtual.current === null) return
      setTexto(novo)
      pendente.current = { id: idAtual.current, texto: novo }
      setEstado('pendente')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => void gravarPendente(), ESPERA_SALVAR)
    }
  }
}

/**
 * Cobertura das palavras-chave da vaga em `texto`, recalculada pouco depois de cada edição.
 * undefined enquanto calcula pela primeira vez; null se a vaga não tem palavras-chave.
 */
export function useCobertura(
  vagaId: string,
  texto: string | null,
  fonte: string,
  tipo: TipoGeracao
) {
  const [cobertura, setCobertura] = useState<Cobertura | null>()
  const primeira = useRef(true)

  useEffect(() => {
    if (texto === null) return
    let ativo = true
    const timer = setTimeout(
      () => calcularCobertura(vagaId, texto, fonte, tipo).then((c) => ativo && setCobertura(c)),
      primeira.current ? 0 : ESPERA_COBERTURA
    )
    primeira.current = false
    return () => {
      ativo = false
      clearTimeout(timer)
    }
  }, [vagaId, texto, fonte, tipo])

  return cobertura
}

/** Aba de um grupo de abas (pequena, densa) */
export function BotaoAba({
  ativa,
  onClick,
  total,
  children
}: {
  ativa: boolean
  onClick: () => void
  total?: ReactNode
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={ativa}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-xs whitespace-nowrap transition-colors duration-150',
        'focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        ativa
          ? 'bg-accent font-medium text-foreground'
          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
      )}
    >
      {children}
      {total !== undefined && (
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{total}</span>
      )}
    </button>
  )
}

/** Lista numerada com divisórias; explicação no topo e texto quando vazia */
export function Lista({
  itens,
  vazio,
  explicacao
}: {
  itens: ReactNode[]
  vazio: string
  explicacao?: string
}) {
  return (
    <div>
      {explicacao && itens.length > 0 && (
        <p className="border-b px-6 py-3 text-sm text-muted-foreground">{explicacao}</p>
      )}
      {itens.length === 0 ? (
        <p className="px-6 py-5 text-sm text-muted-foreground">{vazio}</p>
      ) : (
        <ol className="divide-y">
          {itens.map((item, i) => (
            <li key={i} className="flex gap-4 px-6 py-3">
              <span className="pt-px font-mono text-[11px] text-muted-foreground tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">{item}</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export function Carregando() {
  return (
    <div aria-busy="true" className="space-y-2.5 px-6 py-5">
      <Skeleton className="h-3.5 w-1/2" />
      <Skeleton className="h-3 w-3/4" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="h-3 w-3/5" />
    </div>
  )
}

/**
 * Lado direito da revisão: o texto em Markdown, editável, ou a prévia da página (o mesmo HTML
 * do PDF). O quadro da prévia só é montado com o HTML pronto (trocar o conteúdo de um quadro
 * recém-montado nem sempre redesenha) e é refeito a cada versão.
 */
export function EditorDocumento({
  rotulo,
  idVersao,
  texto,
  idioma,
  tipo,
  onEditar,
  rodape
}: {
  rotulo: string
  /** Versão aberta (null enquanto carrega) */
  idVersao: number | null
  texto: string
  idioma: string
  tipo: TipoGeracao
  onEditar: (texto: string) => void
  /** Linha abaixo do texto (ex.: contagem de palavras da carta) */
  rodape?: ReactNode
}) {
  const [modo, setModo] = useState<'editar' | 'previa'>('editar')
  const [previa, setPrevia] = useState('')

  useEffect(() => {
    if (modo !== 'previa' || idVersao === null) return
    let ativo = true
    setPrevia('')
    previaDocumento(texto, idioma, tipo).then((html) => ativo && setPrevia(html))
    return () => {
      ativo = false
    }
  }, [modo, idVersao])

  return (
    <section aria-label={rotulo} className="flex min-w-0 flex-1 flex-col bg-card">
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b pr-2 pl-6">
        <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
          {rotulo}
        </span>
        <div className="flex items-center gap-1" role="tablist">
          <BotaoAba ativa={modo === 'editar'} onClick={() => setModo('editar')}>
            Editar
          </BotaoAba>
          <BotaoAba ativa={modo === 'previa'} onClick={() => setModo('previa')}>
            Prévia
          </BotaoAba>
        </div>
      </div>

      {idVersao === null ? (
        <Carregando />
      ) : modo === 'editar' ? (
        <textarea
          key={idVersao}
          value={texto}
          onChange={(event) => onEditar(event.target.value)}
          aria-label={`Texto de ${rotulo.toLowerCase()} (Markdown)`}
          spellCheck={false}
          className="min-h-0 w-full max-w-[96ch] flex-1 resize-none bg-transparent px-6 py-5 font-mono text-[13px] leading-6 outline-none"
        />
      ) : previa ? (
        <iframe
          title="Prévia do PDF"
          srcDoc={previa}
          sandbox=""
          className="min-h-0 flex-1 animate-aparecer border-0"
        />
      ) : (
        <Carregando />
      )}
      {rodape && modo === 'editar' && (
        <div className="shrink-0 border-t px-6 py-2 font-mono text-[11px] text-muted-foreground">
          {rodape}
        </div>
      )}
    </section>
  )
}

export type Exportacao =
  | { arquivo: string; conferencia?: ConferenciaPdf }
  | { erro: string }
  | null

/** Resultado do PDF exportado: o arquivo e, no currículo, a conferência da leitura (ATS) */
export function FaixaExportacao({ exportacao }: { exportacao: Exportacao }) {
  if (!exportacao) return null
  if ('erro' in exportacao) {
    return (
      <p className="animate-aparecer px-1 text-sm text-destructive" role="alert">
        {exportacao.erro}
      </p>
    )
  }
  const nome = exportacao.arquivo.split(/[\\/]/).pop()
  const conferencia = exportacao.conferencia
  return (
    <div className="animate-aparecer space-y-2 px-1" role="status">
      <div className="flex items-center justify-between gap-3 text-sm">
        <p className="min-w-0 truncate">
          <span className="text-muted-foreground">PDF salvo:</span>{' '}
          <span className="font-mono text-xs">{nome}</span>
        </p>
        <Button variant="outline" size="sm" onClick={() => abrirPdf(exportacao.arquivo)}>
          Abrir PDF
        </Button>
      </div>
      {conferencia &&
        (conferencia.ok ? (
          <p className="text-sm text-muted-foreground">
            Conferido como um ATS lê: o texto do PDF pode ser lido, com {conferencia.paginas}{' '}
            {conferencia.paginas === 1 ? 'página' : 'páginas'}, {conferencia.secoes.length} seções
            {conferencia.palavrasTotal > 0 &&
              ` e ${conferencia.palavrasLidas} de ${conferencia.palavrasTotal} palavras-chave`}
            .
          </p>
        ) : (
          <div className="space-y-1 text-sm">
            <p>Conferência do PDF, como um ATS lê:</p>
            <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
              {conferencia.avisos.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  )
}

/** Quantas palavras tem o texto, sem o cabeçalho (nome e contatos) */
export function contarPalavras(markdown: string): number {
  const corpo = markdown.replace(/^#\s+.*\n(.*\n)?/, '')
  return corpo.split(/\s+/).filter((parte) => /[\p{L}\p{N}]/u.test(parte)).length
}
