import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, FileDown, FolderOpen, Loader2, RotateCw } from 'lucide-react'
import { DialogoAdaptar } from '@/components/adaptacoes/dialogo-adaptar'
import { EstadoGeracao } from '@/components/adaptacoes/estado-geracao'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { useGeracoes } from '@/hooks/use-geracoes'
import { cn } from '@/lib/utils'
import {
  abrirAdaptacao,
  abrirPastaAdaptacao,
  abrirPdf,
  aoConcluirAdaptacao,
  exportarPdf,
  listarAdaptacoes,
  previaAdaptacao,
  salvarAdaptacao,
  type Adaptacao as Versao,
  type AdaptacaoAberta
} from '@/services/adaptacoes'
import type { Vaga } from '@/services/vagas'

/** Espera depois da última tecla para gravar o texto editado */
const ESPERA_SALVAR = 600

type Aba = 'original' | 'mudancas' | 'cortes' | 'lacunas'
type Modo = 'editar' | 'previa'
type EstadoSalvar = 'salvo' | 'pendente' | 'salvando' | 'erro'

const dataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit'
})

interface AdaptacaoProps {
  vaga: Vaga
  /** Versão a abrir; sem ela, a mais recente */
  versaoInicialId?: number | null
  onVoltar: () => void
  onIrParaPerfil: () => void
}

/** Revisão do currículo adaptado: original × adaptado, o que mudou, versões e PDF */
export default function Adaptacao({
  vaga,
  versaoInicialId,
  onVoltar,
  onIrParaPerfil
}: AdaptacaoProps) {
  const [versoes, setVersoes] = useState<Versao[]>()
  const [idAberta, setIdAberta] = useState<number | null>(versaoInicialId ?? null)
  const [aberta, setAberta] = useState<AdaptacaoAberta | null>(null)
  const [erroAbrir, setErroAbrir] = useState<string>()
  const [texto, setTexto] = useState('')
  const [salvar, setSalvar] = useState<EstadoSalvar>('salvo')
  const [aba, setAba] = useState<Aba>('original')
  const [modo, setModo] = useState<Modo>('editar')
  const [previa, setPrevia] = useState('')
  const [dialogoAberto, setDialogoAberto] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [exportacao, setExportacao] = useState<{ arquivo: string } | { erro: string } | null>(
    null
  )
  const geracao = useGeracoes().get(vaga.id)

  // Texto ainda não gravado: gravado depois da espera, ao trocar de versão e ao sair
  const pendente = useRef<{ id: number; texto: string } | null>(null)
  const timerSalvar = useRef<ReturnType<typeof setTimeout>>(undefined)

  async function gravarPendente() {
    clearTimeout(timerSalvar.current)
    const alteracao = pendente.current
    if (!alteracao) return
    pendente.current = null
    setSalvar('salvando')
    try {
      await salvarAdaptacao(alteracao.id, alteracao.texto)
      setSalvar((atual) => (atual === 'salvando' ? 'salvo' : atual))
    } catch {
      setSalvar('erro')
    }
  }

  // Versões da vaga; abre a pedida ou a mais recente. Uma geração nova desta vaga entra aberta.
  useEffect(() => {
    let ativo = true
    listarAdaptacoes(vaga.id).then((lista) => {
      if (!ativo) return
      setVersoes(lista)
      setIdAberta((atual) => (atual && lista.some((v) => v.id === atual) ? atual : (lista[0]?.id ?? null)))
    })
    const cancelar = aoConcluirAdaptacao(({ adaptacao }) => {
      if (adaptacao.vagaId !== vaga.id) return
      listarAdaptacoes(vaga.id).then((lista) => {
        if (!ativo) return
        setVersoes(lista)
        trocarVersao(adaptacao.id)
      })
    })
    return () => {
      ativo = false
      cancelar()
      gravarPendente()
    }
  }, [vaga.id])

  // Carrega a versão aberta
  useEffect(() => {
    if (idAberta === null) return
    let ativo = true
    setErroAbrir(undefined)
    setExportacao(null)
    abrirAdaptacao(idAberta)
      .then((versao) => {
        if (!ativo) return
        setAberta(versao)
        setTexto(versao.texto)
        setSalvar('salvo')
      })
      .catch((erro: Error) => {
        if (!ativo) return
        setAberta(null)
        setErroAbrir(erro.message)
      })
    return () => {
      ativo = false
    }
  }, [idAberta])

  // Prévia: o mesmo HTML do PDF. O quadro só é montado com o HTML pronto (trocar o conteúdo de
  // um quadro recém-montado nem sempre redesenha) e é refeito a cada versão.
  useEffect(() => {
    if (modo !== 'previa' || !aberta) return
    let ativo = true
    setPrevia('')
    previaAdaptacao(texto, aberta.idioma).then((html) => ativo && setPrevia(html))
    return () => {
      ativo = false
    }
  }, [modo, aberta])

  function editar(novo: string) {
    if (!aberta) return
    setTexto(novo)
    setExportacao(null)
    pendente.current = { id: aberta.id, texto: novo }
    setSalvar('pendente')
    clearTimeout(timerSalvar.current)
    timerSalvar.current = setTimeout(gravarPendente, ESPERA_SALVAR)
  }

  function trocarVersao(id: number) {
    gravarPendente()
    setIdAberta(id)
  }

  async function exportar() {
    if (!aberta || exportando) return
    setExportando(true)
    setExportacao(null)
    try {
      await gravarPendente() // o PDF sai do texto gravado
      const resultado = await exportarPdf(aberta.id)
      if ('arquivo' in resultado || 'erro' in resultado) setExportacao(resultado)
    } catch {
      setExportacao({ erro: 'Não foi possível exportar o PDF.' })
    } finally {
      setExportando(false)
    }
  }

  const gerando = geracao?.status === 'gerando'
  const podeGerar = !gerando && versoes !== undefined

  const nomeArquivo = exportacao && 'arquivo' in exportacao ? exportacao.arquivo.split(/[\\/]/).pop() : ''

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Barra da revisão: voltar, vaga, versão e ações */}
      <div className="flex h-12 shrink-0 items-center gap-2 border-b pr-3 pl-2">
        <Button variant="ghost" size="sm" onClick={onVoltar}>
          <ArrowLeft />
          Selecionadas
        </Button>
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />

        {versoes && versoes.length > 0 && (
          <Select value={idAberta ? String(idAberta) : ''} onValueChange={(id) => trocarVersao(Number(id))}>
            <SelectTrigger size="sm" aria-label="Versão" className="font-mono text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {versoes.map((versao) => (
                <SelectItem key={versao.id} value={String(versao.id)} className="font-mono text-xs">
                  v{versao.versao}
                  <span className="text-muted-foreground">
                    {dataHora.format(new Date(versao.criadaEm))}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <span
          className={cn(
            'min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground',
            salvar === 'erro' && 'text-destructive'
          )}
          role="status"
        >
          {aberta &&
            {
              salvo: 'salvo',
              pendente: 'editando',
              salvando: 'salvando...',
              erro: 'não foi possível salvar'
            }[salvar]}
        </span>

        <Button variant="ghost" size="sm" disabled={!podeGerar} onClick={() => setDialogoAberto(true)}>
          <RotateCw />
          Gerar de novo
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Abrir a pasta das versões"
          title="Abrir a pasta das versões"
          disabled={!aberta}
          onClick={() => aberta && abrirPastaAdaptacao(aberta.id)}
        >
          <FolderOpen />
        </Button>
        <Button size="sm" disabled={!aberta || exportando} onClick={exportar}>
          {exportando ? <Loader2 className="animate-spin" /> : <FileDown />}
          Exportar PDF
        </Button>
      </div>

      {(geracao || exportacao) && (
        <div className="shrink-0 space-y-2 border-b px-3 py-2">
          {geracao && (
            <EstadoGeracao geracao={geracao} onTentarDeNovo={() => setDialogoAberto(true)} />
          )}
          {exportacao &&
            ('erro' in exportacao ? (
              <p className="animate-aparecer px-1 text-sm text-destructive" role="alert">
                {exportacao.erro}
              </p>
            ) : (
              <div
                className="flex animate-aparecer items-center justify-between gap-3 px-1 text-sm"
                role="status"
              >
                <p className="min-w-0 truncate">
                  <span className="text-muted-foreground">PDF salvo:</span>{' '}
                  <span className="font-mono text-xs">{nomeArquivo}</span>
                </p>
                <Button variant="outline" size="sm" onClick={() => abrirPdf(exportacao.arquivo)}>
                  Abrir PDF
                </Button>
              </div>
            ))}
        </div>
      )}

      {versoes !== undefined && versoes.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-8">
          {!gerando && (
            <div className="max-w-sm space-y-3 text-sm">
              <p className="text-muted-foreground">
                Esta vaga ainda não tem currículo adaptado.
              </p>
              <Button variant="outline" size="sm" onClick={() => setDialogoAberto(true)}>
                Adaptar currículo
              </Button>
            </div>
          )}
        </div>
      ) : erroAbrir ? (
        <div className="flex flex-1 items-center justify-center p-8">
          <p className="max-w-md text-sm text-destructive" role="alert">
            {erroAbrir}
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          {/* Esquerda: o original e o que a geração explica */}
          <section
            aria-label="Original e mudanças"
            className="flex w-[42%] min-w-[22rem] shrink-0 flex-col border-r"
          >
            <div className="flex h-10 shrink-0 items-center gap-1 border-b px-2" role="tablist">
              <BotaoAba ativa={aba === 'original'} onClick={() => setAba('original')}>
                Original
              </BotaoAba>
              <BotaoAba
                ativa={aba === 'mudancas'}
                onClick={() => setAba('mudancas')}
                total={aberta?.mudancas.length}
              >
                Mudanças
              </BotaoAba>
              <BotaoAba
                ativa={aba === 'cortes'}
                onClick={() => setAba('cortes')}
                total={aberta?.cortes.length}
              >
                Cortes
              </BotaoAba>
              <BotaoAba
                ativa={aba === 'lacunas'}
                onClick={() => setAba('lacunas')}
                total={aberta?.lacunas.length}
              >
                Lacunas
              </BotaoAba>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto" role="tabpanel">
              {!aberta ? (
                <Carregando />
              ) : (
                <div key={`${aberta.id}-${aba}`} className="animate-aparecer">
                  {aba === 'original' ? (
                    <pre className="px-6 py-5 font-mono text-[13px] leading-6 break-words whitespace-pre-wrap text-foreground/80">
                      {aberta.original || 'O texto do original não está disponível.'}
                    </pre>
                  ) : aba === 'mudancas' ? (
                    <Lista
                      vazio="Nenhuma mudança listada."
                      itens={aberta.mudancas.map((item) => (
                        <>
                          <p className="text-sm">{item.mudanca}</p>
                          {item.motivo && (
                            <p className="text-sm text-muted-foreground">{item.motivo}</p>
                          )}
                        </>
                      ))}
                    />
                  ) : aba === 'cortes' ? (
                    <Lista
                      explicacao="Saiu ou foi resumido em relação ao original."
                      vazio="Nada foi cortado do original."
                      itens={aberta.cortes.map((item) => (
                        <p className="text-sm">{item}</p>
                      ))}
                    />
                  ) : (
                    <Lista
                      explicacao="A vaga pede, mas o seu currículo não mostra. Não entrou no currículo adaptado: acrescente só o que for verdade."
                      vazio="Nenhuma lacuna: o currículo mostra o que a vaga pede."
                      itens={aberta.lacunas.map((item) => (
                        <p className="text-sm">{item}</p>
                      ))}
                    />
                  )}
                </div>
              )}
            </div>

            {aberta && (
              <dl className="shrink-0 space-y-1 border-t px-6 py-3 font-mono text-[11px] text-muted-foreground">
                <div className="flex gap-2">
                  <dt className="tracking-wider uppercase">Base</dt>
                  <dd className="truncate text-foreground/80">{aberta.curriculoBase}</dd>
                  <dt className="ml-3 tracking-wider uppercase">Idioma</dt>
                  <dd className="text-foreground/80">{aberta.idioma}</dd>
                </div>
                {aberta.instrucao && (
                  <div className="flex gap-2">
                    <dt className="tracking-wider uppercase">Instrução</dt>
                    <dd className="line-clamp-2 font-sans text-xs text-foreground/80">
                      {aberta.instrucao}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </section>

          {/* Direita: o currículo adaptado, editável, ou a prévia da página */}
          <section aria-label="Currículo adaptado" className="flex min-w-0 flex-1 flex-col bg-card">
            <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b pr-2 pl-6">
              <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Adaptado {aberta && `· v${aberta.versao}`}
              </span>
              <div className="flex items-center gap-1">
                <BotaoAba ativa={modo === 'editar'} onClick={() => setModo('editar')}>
                  Editar
                </BotaoAba>
                <BotaoAba ativa={modo === 'previa'} onClick={() => setModo('previa')}>
                  Prévia
                </BotaoAba>
              </div>
            </div>

            {!aberta ? (
              <Carregando />
            ) : modo === 'editar' ? (
              <textarea
                key={aberta.id}
                value={texto}
                onChange={(event) => editar(event.target.value)}
                aria-label="Texto do currículo adaptado (Markdown)"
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
          </section>
        </div>
      )}

      <DialogoAdaptar
        vaga={vaga}
        open={dialogoAberto}
        onOpenChange={setDialogoAberto}
        baseInicial={aberta?.curriculoBase}
        instrucaoInicial={aberta?.instrucao ?? undefined}
        onIrParaPerfil={onIrParaPerfil}
      />
    </div>
  )
}

function BotaoAba({
  ativa,
  onClick,
  total,
  children
}: {
  ativa: boolean
  onClick: () => void
  total?: number
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={ativa}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-xs transition-colors duration-150',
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

function Lista({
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

function Carregando() {
  return (
    <div aria-busy="true" className="space-y-2.5 px-6 py-5">
      <Skeleton className="h-3.5 w-1/2" />
      <Skeleton className="h-3 w-3/4" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="h-3 w-3/5" />
    </div>
  )
}
