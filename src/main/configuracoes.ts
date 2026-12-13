// Configurações do app, guardadas no arquivo configuracoes.json dentro da pasta de dados do
// app (ex.: ~/.config/Jobsmith no Linux). Se o arquivo não existir ou estiver inválido,
// valem os padrões (cada configuração ausente = comportamento automático).

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { app } from 'electron'

export interface Configuracoes {
  /** Pasta de configuração do Claude Code (a conta usada). Ausente = a do ambiente. */
  claudeConfigDir?: string
}

function caminho(): string {
  return join(app.getPath('userData'), 'configuracoes.json')
}

export async function lerConfiguracoes(): Promise<Configuracoes> {
  try {
    const dados = JSON.parse(await readFile(caminho(), 'utf8'))
    const configuracoes: Configuracoes = {}
    if (typeof dados?.claudeConfigDir === 'string' && dados.claudeConfigDir) {
      configuracoes.claudeConfigDir = dados.claudeConfigDir
    }
    return configuracoes
  } catch {
    return {}
  }
}

/** Grava uma configuração; `undefined` remove (volta ao automático) */
export async function gravarConfiguracao<C extends keyof Configuracoes>(
  chave: C,
  valor: Configuracoes[C]
): Promise<void> {
  const configuracoes = await lerConfiguracoes()
  if (valor === undefined) delete configuracoes[chave]
  else configuracoes[chave] = valor

  // Grava num arquivo temporário e troca, para nunca deixar o arquivo pela metade
  const destino = caminho()
  await mkdir(dirname(destino), { recursive: true })
  const temporario = `${destino}.tmp`
  await writeFile(temporario, JSON.stringify(configuracoes, null, 2))
  await rename(temporario, destino)
}
