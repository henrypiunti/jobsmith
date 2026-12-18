import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { BotaoAba } from '@/components/adaptacoes/partes-revisao'
import { RevisaoCarta } from '@/components/adaptacoes/revisao-carta'
import { RevisaoCurriculo } from '@/components/adaptacoes/revisao-curriculo'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import type { TipoGeracao } from '@/services/adaptacoes'
import type { Vaga } from '@/services/vagas'

interface AdaptacaoProps {
  vaga: Vaga
  /** Documento que abre primeiro: o currículo adaptado ou a carta */
  documentoInicial?: TipoGeracao
  /** Versão a abrir do documento inicial; sem ela, a mais recente */
  versaoInicialId?: number | null
  onVoltar: () => void
  onIrParaPerfil: () => void
}

/** Revisão do que foi gerado para a vaga: o currículo adaptado e a carta de apresentação */
export default function Adaptacao({
  vaga,
  documentoInicial = 'curriculo',
  versaoInicialId,
  onVoltar,
  onIrParaPerfil
}: AdaptacaoProps) {
  const [documento, setDocumento] = useState<TipoGeracao>(documentoInicial)
  // Versão do currículo aberta (a carta nova sai dela por padrão)
  const [curriculoAbertoId, setCurriculoAbertoId] = useState<number | null>(null)

  const inicioBarra = (
    <>
      <Button variant="ghost" size="sm" onClick={onVoltar}>
        <ArrowLeft />
        Selecionadas
      </Button>
      <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />
      <div className="flex items-center gap-1" role="tablist" aria-label="Documento">
        <BotaoAba ativa={documento === 'curriculo'} onClick={() => setDocumento('curriculo')}>
          Currículo
        </BotaoAba>
        <BotaoAba ativa={documento === 'carta'} onClick={() => setDocumento('carta')}>
          Carta
        </BotaoAba>
      </div>
      <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />
    </>
  )

  // As duas revisões ficam montadas: trocar de aba não perde a versão aberta nem a edição
  return (
    <>
      <div className={documento === 'curriculo' ? 'contents' : 'hidden'}>
        <RevisaoCurriculo
          vaga={vaga}
          versaoInicialId={documentoInicial === 'curriculo' ? versaoInicialId : null}
          inicioBarra={inicioBarra}
          onAbrirVersao={(versao) => setCurriculoAbertoId(versao.id)}
          onIrParaPerfil={onIrParaPerfil}
        />
      </div>
      <div className={documento === 'carta' ? 'contents' : 'hidden'}>
        <RevisaoCarta
          vaga={vaga}
          cartaInicialId={documentoInicial === 'carta' ? versaoInicialId : null}
          curriculoAbertoId={curriculoAbertoId}
          inicioBarra={inicioBarra}
        />
      </div>
    </>
  )
}
