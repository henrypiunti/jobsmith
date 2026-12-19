import { useEffect, useState, type ReactNode } from 'react'
import { Check, Copy, FileDown, FolderOpen, Loader2, RotateCw } from 'lucide-react'
import { DialogoCarta } from '@/components/adaptacoes/dialogo-carta'
import { EstadoGeracao } from '@/components/adaptacoes/estado-geracao'
import { PalavrasChave } from '@/components/adaptacoes/palavras-chave'
import {
  contarPalavras,
  dataHora,
  EditorDocumento,
  FaixaExportacao,
  ROTULO_SALVAR,
  useCobertura,
  useTextoEditavel,
  type Exportacao
} from '@/components/adaptacoes/partes-revisao'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { chaveGeracao, useGeracoes } from '@/hooks/use-geracoes'
import { cn } from '@/lib/utils'
import { aoConcluirAdaptacao, copiarTexto, listarAdaptacoes, type Adaptacao } from '@/services/adaptacoes'
import {
  abrirCarta,
  abrirPastaCarta,
  exportarCartaPdf,
  listarCartas,
  salvarCarta,
  type Carta,
  type CartaAberta
} from '@/services/cartas'
import type { Vaga } from '@/services/vagas'

/** Tamanho que a carta deve respeitar (o pedido ao Claude Code usa o mesmo limite) */
const PALAVRAS_MAXIMO = 250

interface RevisaoCartaProps {
  vaga: Vaga
  /** Carta a abrir; sem ela, a mais recente */
  cartaInicialId?: number | null
  /** Versão do currículo que a revisão do currículo tem aberta (fonte padrão da carta) */
  curriculoAbertoId: number | null
  /** Início da barra (voltar e troca entre currículo e carta) */
  inicioBarra: ReactNode
}

/** Revisão da carta de apresentação: texto, palavras-chave, versões, copiar e PDF */
export function RevisaoCarta({
  vaga,
  cartaInicialId,
  curriculoAbertoId,
  inicioBarra
}: RevisaoCartaProps) {
  const [cartas, setCartas] = useState<Carta[]>()
  const [curriculos, setCurriculos] = useState<Adaptacao[]>([])
  const [idAberta, setIdAberta] = useState<number | null>(cartaInicialId ?? null)
  const [aberta, setAberta] = useState<CartaAberta | null>(null)
  const [erroAbrir, setErroAbrir] = useState<string>()
  const [dialogoAberto, setDialogoAberto] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [exportacao, setExportacao] = useState<Exportacao>(null)
  const [copiado, setCopiado] = useState(false)
  const geracao = useGeracoes().get(chaveGeracao(vaga.id, 'carta'))
  const editavel = useTextoEditavel(salvarCarta)
  const cobertura = useCobertura(
    vaga.id,
    aberta ? editavel.texto : null,
    aberta?.textoCurriculo ?? '',
    'carta'
  )

  // Cartas e versões do currículo da vaga; abre a carta pedida ou a mais recente. Uma carta
  // nova desta vaga entra aberta.
  useEffect(() => {
    let ativo = true
    listarAdaptacoes(vaga.id).then((lista) => ativo && setCurriculos(lista))
    listarCartas(vaga.id).then((lista) => {
      if (!ativo) return
      setCartas(lista)
      setIdAberta((atual) =>
        atual && lista.some((c) => c.id === atual) ? atual : (lista[0]?.id ?? null)
      )
    })
    const cancelar = aoConcluirAdaptacao((concluida) => {
      if (concluida.vaga.id !== vaga.id) return
      if (concluida.tipo === 'curriculo') {
        listarAdaptacoes(vaga.id).then((lista) => ativo && setCurriculos(lista))
        return
      }
      listarCartas(vaga.id).then((lista) => {
        if (!ativo) return
        setCartas(lista)
        setIdAberta(concluida.carta.id)
      })
    })
    return () => {
      ativo = false
      cancelar()
    }
  }, [vaga.id])

  useEffect(() => {
    if (idAberta === null) return
    let ativo = true
    setErroAbrir(undefined)
    setExportacao(null)
    abrirCarta(idAberta)
      .then((carta) => {
        if (!ativo) return
        setAberta(carta)
        editavel.carregar(carta.id, carta.texto)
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

  // A confirmação de "copiado" some depois de alguns segundos
  useEffect(() => {
    if (!copiado) return
    const timer = setTimeout(() => setCopiado(false), 2000)
    return () => clearTimeout(timer)
  }, [copiado])

  async function exportar() {
    if (!aberta || exportando) return
    setExportando(true)
    setExportacao(null)
    try {
      await editavel.gravarPendente()
      const resultado = await exportarCartaPdf(aberta.id)
      if ('arquivo' in resultado || 'erro' in resultado) setExportacao(resultado)
    } catch {
      setExportacao({ erro: 'Não foi possível exportar o PDF.' })
    } finally {
      setExportando(false)
    }
  }

  async function copiar() {
    await copiarTexto(editavel.texto)
    setCopiado(true)
  }

  const gerando = geracao?.status === 'gerando'
  const podeGerar = !gerando && curriculos.length > 0
  const palavras = aberta ? contarPalavras(editavel.texto) : 0
  const origem = curriculos.find((curriculo) => curriculo.id === aberta?.adaptacaoId)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b pr-3 pl-2">
        {inicioBarra}

        {cartas && cartas.length > 0 && (
          <Select value={idAberta ? String(idAberta) : ''} onValueChange={(id) => setIdAberta(Number(id))}>
            <SelectTrigger size="sm" aria-label="Versão da carta" className="font-mono text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {cartas.map((carta) => (
                <SelectItem key={carta.id} value={String(carta.id)} className="font-mono text-xs">
                  v{carta.versao}
                  <span className="text-muted-foreground">
                    {dataHora.format(new Date(carta.criadaEm))}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <span
          className={cn(
            'min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground',
            editavel.estado === 'erro' && 'text-destructive'
          )}
          role="status"
        >
          {aberta && ROTULO_SALVAR[editavel.estado]}
        </span>

        {cartas && cartas.length > 0 && (
          <>
            <Button variant="ghost" size="sm" disabled={!podeGerar} onClick={() => setDialogoAberto(true)}>
              <RotateCw />
              Gerar de novo
            </Button>
            <Button variant="ghost" size="sm" disabled={!aberta} onClick={copiar}>
              {copiado ? <Check className="animate-destacar text-primary" /> : <Copy />}
              {copiado ? 'Copiado' : 'Copiar texto'}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Abrir a pasta das versões"
              title="Abrir a pasta das versões"
              disabled={!aberta}
              onClick={() => aberta && abrirPastaCarta(aberta.id)}
            >
              <FolderOpen />
            </Button>
            <Button size="sm" disabled={!aberta || exportando} onClick={exportar}>
              {exportando ? <Loader2 className="animate-spin" /> : <FileDown />}
              Exportar PDF
            </Button>
          </>
        )}
      </div>

      {(geracao || exportacao) && (
        <div className="shrink-0 space-y-2 border-b px-3 py-2">
          {geracao && (
            <EstadoGeracao geracao={geracao} onTentarDeNovo={() => setDialogoAberto(true)} />
          )}
          <FaixaExportacao exportacao={exportacao} />
        </div>
      )}

      {cartas !== undefined && cartas.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-8">
          {!gerando && (
            <div className="max-w-sm space-y-3 text-sm">
              {curriculos.length === 0 ? (
                <p className="text-muted-foreground">
                  A carta é escrita a partir do currículo adaptado. Adapte o currículo para esta
                  vaga primeiro.
                </p>
              ) : (
                <>
                  <p className="text-muted-foreground">
                    Esta vaga ainda não tem carta. Ela é escrita a partir de uma versão do currículo
                    adaptado, com as palavras-chave da vaga.
                  </p>
                  <Button size="sm" onClick={() => setDialogoAberto(true)}>
                    Gerar carta
                  </Button>
                </>
              )}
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
          <section
            aria-label="Palavras-chave da carta"
            className="flex w-[42%] min-w-[24rem] shrink-0 flex-col border-r"
          >
            <div className="flex h-10 shrink-0 items-center border-b px-6">
              <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Palavras-chave na carta
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <PalavrasChave
                cobertura={cobertura}
                tituloNaFonte="No currículo, fora da carta"
                explicacaoNaFonte="Estão no currículo de origem e podem entrar na carta."
              />
            </div>
            {aberta && (
              <dl className="shrink-0 space-y-1 border-t px-6 py-3 font-mono text-[11px] text-muted-foreground">
                <div className="flex gap-2">
                  <dt className="tracking-wider uppercase">Origem</dt>
                  <dd className="truncate text-foreground/80">
                    {origem ? `currículo adaptado v${origem.versao}` : 'versão apagada'}
                  </dd>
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

          <EditorDocumento
            rotulo={aberta ? `Carta · v${aberta.versao}` : 'Carta'}
            idVersao={aberta?.id ?? null}
            texto={editavel.texto}
            idioma={aberta?.idioma ?? 'pt-BR'}
            tipo="carta"
            onEditar={(texto) => {
              setExportacao(null)
              editavel.editar(texto)
            }}
            rodape={
              <span className={cn(palavras > PALAVRAS_MAXIMO && 'text-destructive')}>
                {palavras} de até {PALAVRAS_MAXIMO} palavras
              </span>
            }
          />
        </div>
      )}

      <DialogoCarta
        vaga={vaga}
        versoes={curriculos}
        open={dialogoAberto}
        onOpenChange={setDialogoAberto}
        adaptacaoInicialId={aberta?.adaptacaoId ?? curriculoAbertoId}
        instrucaoInicial={aberta?.instrucao ?? undefined}
      />
    </div>
  )
}
