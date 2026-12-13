// Tipos das contas do Claude Code, compartilhados entre o processo principal
// (src/main/claude.ts), o preload e a tela (src/renderer/src/services/claude.ts). Só tipos.

/**
 * Uma conta do Claude Code na máquina. Cada conta é uma pasta de configuração
 * (a padrão é ~/.claude; outras são escolhidas com a variável CLAUDE_CONFIG_DIR).
 */
export interface ContaClaude {
  pasta: string // caminho absoluto
  pastaExibicao: string // com ~ no lugar da pasta pessoal, ex.: "~/.claude-personal"
  logado: boolean
  email: string | null
  /** Assinatura do claude.ai (ex.: "pro", "max", "team") ou null */
  assinatura: string | null
  /** Forma de login (ex.: "claude.ai") ou null sem login */
  metodo: string | null
}

export interface EstadoContasClaude {
  contas: ContaClaude[]
  /** Pasta escolhida no app; null = automática (a do ambiente em que o app foi aberto) */
  escolhida: string | null
  /** Pasta usada no modo automático */
  ambiente: string
}

/** Resultado de trocar a conta: o estado atualizado ou o erro */
export type ResultadoConta = { estado: EstadoContasClaude } | { erro: string }
