import { useState } from 'react'
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { DialogoEditarVaga } from '@/components/vagas/dialogo-editar-vaga'
import { DialogoExcluirVaga } from '@/components/vagas/dialogo-excluir-vaga'
import type { Vaga } from '@/services/vagas'

interface MenuAcoesVagaProps {
  vaga: Vaga
  /** Currículo ou carta em geração: a vaga não pode ser editada nem excluída até terminar */
  ocupada: boolean
  /** Versões de currículo adaptado da vaga (o diálogo de excluir diz o que sai junto) */
  versoes: number
  /** Versões de carta de apresentação da vaga */
  cartas: number
  onEditada: (vaga: Vaga) => void
  onExcluida: (vaga: Vaga) => void
}

/** Menu ⋯ do painel da vaga, com os diálogos de editar e excluir */
export function MenuAcoesVaga({
  vaga,
  ocupada,
  versoes,
  cartas,
  onEditada,
  onExcluida
}: MenuAcoesVagaProps) {
  const [edicaoAberta, setEdicaoAberta] = useState(false)
  const [exclusaoAberta, setExclusaoAberta] = useState(false)

  return (
    <>
      {/* modal={false}: o menu abre um diálogo, que cuida do foco e do bloqueio da tela */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Mais ações da vaga">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={ocupada} onSelect={() => setEdicaoAberta(true)}>
            <Pencil />
            Editar vaga
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={ocupada}
            onSelect={() => setExclusaoAberta(true)}
          >
            <Trash2 />
            Excluir vaga
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogoEditarVaga
        vaga={vaga}
        open={edicaoAberta}
        onOpenChange={setEdicaoAberta}
        adaptada={versoes > 0}
        onSalva={onEditada}
      />
      <DialogoExcluirVaga
        vaga={vaga}
        open={exclusaoAberta}
        onOpenChange={setExclusaoAberta}
        versoes={versoes}
        cartas={cartas}
        onExcluida={onExcluida}
      />
    </>
  )
}
