import { useEffect, useState, type ReactNode } from 'react'
import { FileDown, FolderOpen, Loader2, RotateCw } from 'lucide-react'
import { DialogoAdaptar } from '@/components/adaptacoes/dialogo-adaptar'
import { EstadoGeracao } from '@/components/adaptacoes/estado-geracao'
import { PalavrasChave } from '@/components/adaptacoes/palavras-chave'
import {
  BotaoAba,
  Carregando,
  dataHora,
  EditorDocumento,
  FaixaExportacao,
  Lista,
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
import {
  abrirAdaptacao,
  abrirPastaAdaptacao,
  aoConcluirAdaptacao,
  exportarPdf,
  listarAdaptacoes,
  salvarAdaptacao,
  type Adaptacao as Versao,
  type AdaptacaoAberta
} from '@/services/adaptacoes'
import type { Vaga } from '@/services/vagas'

type Aba = 'original' | 'palavras' | 'mudancas' | 'cortes' | 'lacunas'

interface RevisaoCurriculoProps {
  vaga: Vaga
  /** Versão a abrir; sem ela, a mais recente */
  versaoInicialId?: number | null
  /** Início da barra (voltar e troca entre currículo e carta) */
  inicioBarra: ReactNode
  /** Avisa a versão aberta (a carta usa como fonte padrão) */
  onAbrirVersao: (versao: Versao) => void
  onIrParaPerfil: () => void
}

/** Revisão do currículo adaptado: original × adaptado, palavras-chave, o que mudou e PDF */
export function RevisaoCurriculo({
  vaga,
  versaoInicialId,
  inicioBarra,
  onAbrirVersao,
  onIrParaPerfil
}: RevisaoCurriculoProps) {
  const [versoes, setVersoes] = useState<Versao[]>()
  const [idAberta, setIdAberta] = useState<number | null>(versaoInicialId ?? null)
  const [aberta, setAberta] = useState<AdaptacaoAberta | null>(null)
  const [erroAbrir, setErroAbrir] = useState<string>()
  const [aba, setAba] = useState<Aba>('original')
  const [dialogoAberto, setDialogoAberto] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [exportacao, setExportacao] = useState<Exportacao>(null)
  const geracao = useGeracoes().get(chaveGeracao(vaga.id, 'curriculo'))
  const editavel = useTextoEditavel(salvarAdaptacao)
  const cobertura = useCobertura(
    vaga.id,
    aberta ? editavel.texto : null,
    aberta?.original ?? '',
    'curriculo'
  )

  // Versões da vaga; abre a pedida ou a mais recente. Uma geração nova desta vaga entra aberta.
  useEffect(() => {
    let ativo = true
    listarAdaptacoes(vaga.id).then((lista) => {
      if (!ativo) return
      setVersoes(lista)
      setIdAberta((atual) =>
        atual && lista.some((v) => v.id === atual) ? atual : (lista[0]?.id ?? null)
      )
    })
    const cancelar = aoConcluirAdaptacao((concluida) => {
      if (concluida.tipo !== 'curriculo' || concluida.vaga.id !== vaga.id) return
      listarAdaptacoes(vaga.id).then((lista) => {
        if (!ativo) return
        setVersoes(lista)
        setIdAberta(concluida.adaptacao.id)
      })
    })
    return () => {
      ativo = false
      cancelar()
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
        editavel.carregar(versao.id, versao.texto)
        onAbrirVersao(versao)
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

  async function exportar() {
    if (!aberta || exportando) return
    setExportando(true)
    setExportacao(null)
    try {
      await editavel.gravarPendente() // o PDF sai do texto gravado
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Barra da revisão: voltar, documento, versão e ações */}
      <div className="flex h-12 shrink-0 items-center gap-2 border-b pr-3 pl-2">
        {inicioBarra}

        {versoes && versoes.length > 0 && (
          <Select
            value={idAberta ? String(idAberta) : ''}
            onValueChange={(id) => setIdAberta(Number(id))}
          >
            <SelectTrigger size="sm" aria-label="Versão do currículo" className="font-mono text-xs">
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
            editavel.estado === 'erro' && 'text-destructive'
          )}
          role="status"
        >
          {aberta && ROTULO_SALVAR[editavel.estado]}
        </span>

        <Button
          variant="ghost"
          size="sm"
          disabled={!podeGerar}
          onClick={() => setDialogoAberto(true)}
        >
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
          <FaixaExportacao exportacao={exportacao} />
        </div>
      )}

      {versoes !== undefined && versoes.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-8">
          {!gerando && (
            <div className="max-w-sm space-y-3 text-sm">
              <p className="text-muted-foreground">Esta vaga ainda não tem currículo adaptado.</p>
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
          {/* Esquerda: o original, as palavras-chave e o que a geração explica */}
          <section
            aria-label="Original e mudanças"
            className="flex w-[42%] min-w-[24rem] shrink-0 flex-col border-r"
          >
            <div
              className="flex h-10 shrink-0 items-center gap-0.5 overflow-x-auto border-b px-2 [scrollbar-width:none]"
              role="tablist"
            >
              <BotaoAba ativa={aba === 'original'} onClick={() => setAba('original')}>
                Original
              </BotaoAba>
              <BotaoAba
                ativa={aba === 'palavras'}
                onClick={() => setAba('palavras')}
                total={cobertura ? `${cobertura.percentual}%` : undefined}
              >
                Palavras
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
                  ) : aba === 'palavras' ? (
                    <PalavrasChave
                      cobertura={cobertura}
                      tituloNaFonte="Você tem, fora desta versão"
                      explicacaoNaFonte="Estão no seu currículo original ou nas skills do perfil e podem entrar no texto ao lado."
                    />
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
          <EditorDocumento
            rotulo={aberta ? `Currículo adaptado · v${aberta.versao}` : 'Currículo adaptado'}
            idVersao={aberta?.id ?? null}
            texto={editavel.texto}
            idioma={aberta?.idioma ?? 'pt-BR'}
            tipo="curriculo"
            onEditar={(texto) => {
              setExportacao(null)
              editavel.editar(texto)
            }}
          />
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
