// Datas de períodos no currículo, no formato único que o prompt pede (ver prompt-adaptacao.ts)

// Mês por extenso ou abreviado (pt e en) → número
const MESES: [RegExp, number][] = [
  [/^jan/, 1], [/^(fev|feb)/, 2], [/^mar/, 3], [/^(abr|apr)/, 4], [/^(mai|may)/, 5],
  [/^jun/, 6], [/^jul/, 7], [/^(ago|aug)/, 8], [/^(set|sep)/, 9], [/^(out|oct)/, 10],
  [/^nov/, 11], [/^(dez|dec)/, 12]
]
const DATA_POR_EXTENSO =
  '\\b(jan(?:eiro|uary)?|fev(?:ereiro)?|feb(?:ruary)?|mar(?:[çc]o|ch)?|abr(?:il)?|apr(?:il)?|mai(?:o)?|may|jun(?:ho|e)?|jul(?:ho|y)?|ago(?:sto)?|aug(?:ust)?|set(?:embro)?|sep(?:t(?:ember)?)?|out(?:ubro)?|oct(?:ober)?|nov(?:embro|ember)?|dez(?:embro)?|dec(?:ember)?)\\.?(?:\\/|\\s+de\\s+|\\s+)((?:19|20)\\d{2})\\b'
const NO_PERIODO = [
  new RegExp(`${DATA_POR_EXTENSO}(?=\\s*[–—-])`, 'gi'), // abre um período: "jan/2024 – ..."
  new RegExp(`(?<=[–—-]\\s*)${DATA_POR_EXTENSO}`, 'gi') // fecha um período: "... – dez/2024"
]

/**
 * Datas de períodos por extenso ou abreviadas ("jan/2024 – mar 2025", "Jan 2024 – Present")
 * passam para MM/AAAA, o formato único que o prompt pede (o ATS lê melhor). Só mexe em datas
 * que abrem ou fecham um período; datas soltas no texto ficam como estão.
 */
export function normalizarDatas(markdown: string): string {
  let texto = markdown
  for (const padrao of NO_PERIODO) {
    texto = texto.replace(padrao, (original, mes: string, ano: string) => {
      const numero = MESES.find(([prefixo]) => prefixo.test(mes.toLowerCase()))?.[1]
      return numero ? `${String(numero).padStart(2, '0')}/${ano}` : original
    })
  }
  return texto
}
