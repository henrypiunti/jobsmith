// Arquivos de texto do currículo adaptado e da carta (ver adaptacoes.ts e cartas.ts): gravação
// segura, nome da próxima versão e a pasta no gerenciador de arquivos.

import { existsSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { shell } from 'electron'

/** Grava num arquivo temporário e troca, para nunca deixar o arquivo pela metade */
export async function gravarAtomico(arquivo: string, texto: string): Promise<void> {
  await mkdir(dirname(arquivo), { recursive: true })
  const temporario = `${arquivo}.tmp`
  await writeFile(temporario, texto)
  await rename(temporario, arquivo)
}

/**
 * Próxima versão depois de `ultima` e o arquivo dela na pasta ("v3.md" ou "carta-v3.md"). Pula
 * os números cujo arquivo já existe, para nunca sobrescrever um arquivo da pessoa.
 */
export function proximoArquivoVersao(
  pasta: string,
  prefixo: 'v' | 'carta-v',
  ultima: number
): { versao: number; arquivo: string } {
  let versao = ultima + 1
  while (existsSync(join(pasta, `${prefixo}${versao}.md`))) versao++
  return { versao, arquivo: join(pasta, `${prefixo}${versao}.md`) }
}

/** Abre no gerenciador de arquivos a pasta do arquivo (criando-a, se a pessoa apagou) */
export async function abrirPastaDoArquivo(arquivo: string): Promise<void> {
  await mkdir(dirname(arquivo), { recursive: true })
  await shell.openPath(dirname(arquivo))
}
