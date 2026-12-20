import { useEffect, useState } from 'react'
import { aoConcluirAdaptacao, contarAdaptacoes } from '@/services/adaptacoes'
import { contarCartas } from '@/services/cartas'

interface ContagensPorVaga {
  /** Versões de currículo adaptado de cada vaga */
  versoes: Record<string, number>
  /** Versões de carta de apresentação de cada vaga */
  cartas: Record<string, number>
}

/** Quantas versões de currículo adaptado e de carta cada vaga tem, sempre atualizado */
export function useContagensPorVaga(): ContagensPorVaga {
  const [versoes, setVersoes] = useState<Record<string, number>>({})
  const [cartas, setCartas] = useState<Record<string, number>>({})

  useEffect(() => {
    const contar = () => {
      contarAdaptacoes().then(setVersoes)
      contarCartas().then(setCartas)
    }
    contar()
    // Uma geração terminou (de qualquer vaga): reconta
    return aoConcluirAdaptacao(contar)
  }, [])

  return { versoes, cartas }
}
