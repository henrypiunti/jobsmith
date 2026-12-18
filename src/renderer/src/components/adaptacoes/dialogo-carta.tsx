import { useEffect, useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { dataHora } from '@/components/adaptacoes/partes-revisao'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { Adaptacao } from '@/services/adaptacoes'
import { gerarCarta } from '@/services/cartas'
import type { Vaga } from '@/services/vagas'

interface DialogoCartaProps {
  vaga: Vaga
  /** Versões do currículo adaptado da vaga (a carta sai de uma delas) */
  versoes: Adaptacao[]
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Versão do currículo que começa escolhida */
  adaptacaoInicialId?: number | null
  instrucaoInicial?: string
}

/** Pede a carta de apresentação: a versão do currículo de origem e uma instrução opcional */
export function DialogoCarta({
  vaga,
  versoes,
  open,
  onOpenChange,
  adaptacaoInicialId,
  instrucaoInicial
}: DialogoCartaProps) {
  const [adaptacaoId, setAdaptacaoId] = useState('')
  const [instrucao, setInstrucao] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()

  // A cada abertura, volta ao início
  useEffect(() => {
    if (!open) return
    setErro(undefined)
    setInstrucao(instrucaoInicial ?? '')
    const inicial = versoes.find((versao) => versao.id === adaptacaoInicialId) ?? versoes[0]
    setAdaptacaoId(inicial ? String(inicial.id) : '')
  }, [open, adaptacaoInicialId, instrucaoInicial, versoes])

  async function gerar(event: FormEvent) {
    event.preventDefault()
    if (!adaptacaoId || enviando) return
    setEnviando(true)
    setErro(undefined)
    try {
      const resultado = await gerarCarta(Number(adaptacaoId), instrucao)
      if ('erro' in resultado) setErro(resultado.erro)
      else onOpenChange(false)
    } catch {
      setErro('Não foi possível começar a carta.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="gap-1.5 px-6 pt-6 pb-5 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">
            Carta de apresentação
          </DialogTitle>
          <DialogDescription>
            {vaga.titulo} · {vaga.empresa}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={gerar}>
          <div className="space-y-5 border-t px-6 py-5">
            <div className="space-y-2">
              <Label htmlFor="carta-curriculo">Currículo de origem</Label>
              <Select value={adaptacaoId} onValueChange={setAdaptacaoId}>
                <SelectTrigger id="carta-curriculo" className="w-full">
                  <SelectValue placeholder="Escolha uma versão" />
                </SelectTrigger>
                <SelectContent>
                  {versoes.map((versao) => (
                    <SelectItem key={versao.id} value={String(versao.id)}>
                      Currículo adaptado v{versao.versao}
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {dataHora.format(new Date(versao.criadaEm))}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="carta-instrucao">
                Instrução <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Textarea
                id="carta-instrucao"
                value={instrucao}
                onChange={(event) => setInstrucao(event.target.value)}
                placeholder="Ex.: comente a experiência com e-commerce."
                maxLength={1000}
                className="max-h-40 min-h-20 resize-none"
              />
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              Até 250 palavras, no idioma da vaga, em tom direto e profissional. A carta usa as
              palavras-chave da vaga e só o que está nesta versão do currículo: nada é inventado.
            </p>

            {erro && (
              <p className="animate-aparecer text-sm text-destructive" role="alert">
                {erro}
              </p>
            )}
          </div>

          <DialogFooter className="border-t px-6 py-4">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!adaptacaoId || enviando}>
              {enviando && <Loader2 className="animate-spin" />}
              Gerar carta
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
