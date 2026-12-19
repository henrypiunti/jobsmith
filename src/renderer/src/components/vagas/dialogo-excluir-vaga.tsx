import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { excluirVaga, type Vaga } from '@/services/vagas'

interface DialogoExcluirVagaProps {
  vaga: Vaga
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Versões de currículo adaptado e de carta da vaga, que saem junto com ela */
  versoes: number
  cartas: number
  onExcluida: (vaga: Vaga) => void
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** O que sai junto com a vaga, ex.: "2 versões de currículo adaptado e 1 carta" */
function geradosDa(versoes: number, cartas: number): string | null {
  const partes = [
    versoes > 0 && plural(versoes, 'versão de currículo adaptado', 'versões de currículo adaptado'),
    cartas > 0 && plural(cartas, 'carta de apresentação', 'cartas de apresentação')
  ].filter(Boolean)
  return partes.length > 0 ? partes.join(' e ') : null
}

/** Confirma a exclusão de uma vaga. Não dá para desfazer. */
export function DialogoExcluirVaga({
  vaga,
  open,
  onOpenChange,
  versoes,
  cartas,
  onExcluida
}: DialogoExcluirVagaProps) {
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string>()

  useEffect(() => {
    if (open) setErro(undefined)
  }, [open])

  async function excluir() {
    if (excluindo) return
    setExcluindo(true)
    setErro(undefined)
    try {
      await excluirVaga(vaga.id)
      onOpenChange(false)
      onExcluida(vaga)
    } catch {
      setErro('Não foi possível excluir a vaga. Tente novamente.')
    } finally {
      setExcluindo(false)
    }
  }

  const gerados = geradosDa(versoes, cartas)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        <DialogHeader className="gap-1.5 px-6 pt-6 pb-5 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">Excluir vaga</DialogTitle>
          <DialogDescription>
            {vaga.titulo} · {vaga.empresa}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 border-t px-6 py-5 text-sm leading-relaxed">
          <p>
            {gerados
              ? `A vaga sai do app junto com ${gerados}. Não dá para desfazer.`
              : 'A vaga sai do app. Não dá para desfazer.'}
          </p>
          {gerados && (
            <p className="text-muted-foreground">
              Os arquivos já gerados continuam na pasta de adaptados.
            </p>
          )}
          {erro && (
            <p className="animate-aparecer text-destructive" role="alert">
              {erro}
            </p>
          )}
        </div>

        <DialogFooter className="border-t px-6 py-4">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="destructive" disabled={excluindo} onClick={excluir}>
            {excluindo && <Loader2 className="animate-spin" />}
            Excluir vaga
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
