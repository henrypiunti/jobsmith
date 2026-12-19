import { contextBridge, ipcRenderer } from 'electron'
import type {
  EdicaoVaga,
  NovaVaga,
  PaginaVagas,
  PeriodoCadastro,
  ResultadoCriarVaga,
  StatusVaga,
  Vaga,
  VagaManual
} from '../shared/vagas'
import type {
  ResultadoAdicionar,
  ResultadoExtracao,
  ResultadoOndeUsei,
  Skill
} from '../shared/skills'
import type { EstadoContasClaude, ResultadoConta } from '../shared/claude'
import type {
  Adaptacao,
  Carta,
  Cobertura,
  Geracao,
  GeracaoConcluida,
  PalavraChave,
  PedidoCarta,
  PedidoGeracao,
  ResultadoAbrir,
  ResultadoAbrirCarta,
  ResultadoExportar,
  ResultadoGerar,
  TipoGeracao
} from '../shared/adaptacoes'

export interface EstadoNavegador {
  url: string
  titulo: string
  podeVoltar: boolean
  podeAvancar: boolean
  carregando: boolean
}

export interface Curriculo {
  /** Nome do arquivo dentro da pasta (serve de id) */
  nome: string
  /** Tamanho em bytes */
  tamanho: number
  /** Data da última alteração, em milissegundos */
  modificadoEm: number
}

export interface LimitesNavegador {
  x: number
  y: number
  width: number
  height: number
}

// Navegador integrado (ver src/main/navegador.ts)
const navegador = {
  estado: (): Promise<EstadoNavegador | undefined> => ipcRenderer.invoke('navegador:estado'),
  mostrar: (limites: LimitesNavegador): Promise<void> =>
    ipcRenderer.invoke('navegador:mostrar', limites),
  ocultar: (): Promise<void> => ipcRenderer.invoke('navegador:ocultar'),
  // Devolve uma foto da página real (data URL), para exibir no lugar dela
  congelar: (): Promise<string | null> => ipcRenderer.invoke('navegador:congelar'),
  definirLimites: (limites: LimitesNavegador): Promise<void> =>
    ipcRenderer.invoke('navegador:limites', limites),
  navegar: (url: string): Promise<void> => ipcRenderer.invoke('navegador:navegar', url),
  voltar: (): Promise<void> => ipcRenderer.invoke('navegador:voltar'),
  avancar: (): Promise<void> => ipcRenderer.invoke('navegador:avancar'),
  recarregar: (): Promise<void> => ipcRenderer.invoke('navegador:recarregar'),
  parar: (): Promise<void> => ipcRenderer.invoke('navegador:parar'),
  abrirExterno: (): Promise<void> => ipcRenderer.invoke('navegador:abrir-externo'),
  // Retorna a função para cancelar a inscrição
  aoMudarEstado: (callback: (estado: EstadoNavegador) => void): (() => void) => {
    const ouvinte = (_event: Electron.IpcRendererEvent, estado: EstadoNavegador): void =>
      callback(estado)
    ipcRenderer.on('navegador:estado', ouvinte)
    return () => ipcRenderer.removeListener('navegador:estado', ouvinte)
  },
  // Texto selecionado pela pessoa na página. Retorna a função para cancelar a inscrição
  aoSelecionarTexto: (callback: (texto: string) => void): (() => void) => {
    const ouvinte = (_event: Electron.IpcRendererEvent, texto: string): void => callback(texto)
    ipcRenderer.on('navegador:selecao', ouvinte)
    return () => ipcRenderer.removeListener('navegador:selecao', ouvinte)
  }
}

// Currículos na pasta Jobsmith/curriculos, dentro da pasta Documentos do sistema
// (ver src/main/curriculos.ts).
// As funções que alteram a lista devolvem a lista atualizada, já na ordem salva.
const curriculos = {
  pasta: (): Promise<string> => ipcRenderer.invoke('curriculos:pasta'),
  listar: (): Promise<Curriculo[]> => ipcRenderer.invoke('curriculos:listar'),
  importar: (): Promise<Curriculo[]> => ipcRenderer.invoke('curriculos:importar'),
  reordenar: (nomes: string[]): Promise<Curriculo[]> =>
    ipcRenderer.invoke('curriculos:reordenar', nomes),
  remover: (nome: string): Promise<Curriculo[]> => ipcRenderer.invoke('curriculos:remover', nome),
  abrirPasta: (): Promise<void> => ipcRenderer.invoke('curriculos:abrir-pasta')
}

// Vagas no banco SQLite local (ver src/main/vagas.ts)
const vagas = {
  listar: (
    page: number,
    pageSize: number,
    periodo: PeriodoCadastro = 'todas'
  ): Promise<PaginaVagas> => ipcRenderer.invoke('vagas:listar', page, pageSize, periodo),
  listarSelecionadas: (): Promise<Vaga[]> => ipcRenderer.invoke('vagas:listar-selecionadas'),
  listarIdsPorStatus: (status: StatusVaga): Promise<string[]> =>
    ipcRenderer.invoke('vagas:ids-por-status', status),
  alterarStatus: (id: string, status: StatusVaga): Promise<void> =>
    ipcRenderer.invoke('vagas:alterar-status', id, status),
  buscarPorUrl: (url: string): Promise<VagaManual | null> =>
    ipcRenderer.invoke('vagas:buscar-por-url', url),
  criar: (dados: NovaVaga): Promise<ResultadoCriarVaga> => ipcRenderer.invoke('vagas:criar', dados),
  listarManuais: (): Promise<VagaManual[]> => ipcRenderer.invoke('vagas:listar-manuais'),
  editar: (id: string, dados: EdicaoVaga): Promise<Vaga> =>
    ipcRenderer.invoke('vagas:editar', id, dados),
  excluir: (id: string): Promise<void> => ipcRenderer.invoke('vagas:excluir', id)
}

// Skills da pessoa no banco SQLite, extraídas do currículo padrão pelo Claude Code ou
// adicionadas à mão (ver src/main/skills.ts). As funções devolvem a lista atualizada.
// ondeUsei define ou limpa (texto vazio) onde a pessoa usou uma skill adicionada à mão.
const skills = {
  listar: (): Promise<Skill[]> => ipcRenderer.invoke('skills:listar'),
  extrair: (): Promise<ResultadoExtracao> => ipcRenderer.invoke('skills:extrair'),
  adicionar: (nome: string): Promise<ResultadoAdicionar> =>
    ipcRenderer.invoke('skills:adicionar', nome),
  ondeUsei: (id: number, texto: string): Promise<ResultadoOndeUsei> =>
    ipcRenderer.invoke('skills:onde-usei', id, texto),
  remover: (id: number): Promise<Skill[]> => ipcRenderer.invoke('skills:remover', id)
}

// Contas do Claude Code na máquina e a conta usada pelo app (ver src/main/claude.ts).
// definirConta(null) volta ao automático; escolherPasta devolve null se a pessoa cancelar.
const claude = {
  contas: (): Promise<{ estado: EstadoContasClaude } | { erro: string }> =>
    ipcRenderer.invoke('claude:contas'),
  definirConta: (pasta: string | null): Promise<ResultadoConta> =>
    ipcRenderer.invoke('claude:definir-conta', pasta),
  escolherPasta: (): Promise<ResultadoConta | null> => ipcRenderer.invoke('claude:escolher-pasta')
}

// Currículos adaptados por vaga, gerados pelo Claude Code (ver src/main/adaptacoes.ts).
// gerar() responde na hora; o andamento chega por aoMudarGeracoes e aoConcluir.
const adaptacoes = {
  listarPorVaga: (vagaId: string): Promise<Adaptacao[]> =>
    ipcRenderer.invoke('adaptacoes:listar-por-vaga', vagaId),
  contarPorVaga: (): Promise<Record<string, number>> =>
    ipcRenderer.invoke('adaptacoes:contar-por-vaga'),
  abrir: (id: number): Promise<ResultadoAbrir> => ipcRenderer.invoke('adaptacoes:abrir', id),
  salvar: (id: number, texto: string): Promise<void> =>
    ipcRenderer.invoke('adaptacoes:salvar', id, texto),
  gerar: (pedido: PedidoGeracao): Promise<ResultadoGerar> =>
    ipcRenderer.invoke('adaptacoes:gerar', pedido),
  cancelar: (vagaId: string, tipo: TipoGeracao): Promise<void> =>
    ipcRenderer.invoke('adaptacoes:cancelar', vagaId, tipo),
  descartarErro: (vagaId: string, tipo: TipoGeracao): Promise<void> =>
    ipcRenderer.invoke('adaptacoes:descartar-erro', vagaId, tipo),
  geracoes: (): Promise<Geracao[]> => ipcRenderer.invoke('adaptacoes:geracoes'),
  // HTML completo da página do currículo (o mesmo do PDF), para a prévia
  previa: (texto: string, idioma: string, tipo: TipoGeracao): Promise<string> =>
    ipcRenderer.invoke('adaptacoes:previa', texto, idioma, tipo),
  // Palavras-chave da vaga e a cobertura delas num texto (fonte: de onde o texto saiu)
  palavras: (vagaId: string): Promise<PalavraChave[]> =>
    ipcRenderer.invoke('adaptacoes:palavras', vagaId),
  // (no currículo, as skills adicionadas à mão no perfil também contam como fonte)
  cobertura: (
    vagaId: string,
    texto: string,
    fonte: string,
    tipo: TipoGeracao
  ): Promise<Cobertura | null> =>
    ipcRenderer.invoke('adaptacoes:cobertura', vagaId, texto, fonte, tipo),
  // Copia o texto sem as marcações do Markdown
  copiar: (texto: string): Promise<void> => ipcRenderer.invoke('adaptacoes:copiar', texto),
  exportarPdf: (id: number): Promise<ResultadoExportar> =>
    ipcRenderer.invoke('adaptacoes:exportar-pdf', id),
  abrirArquivo: (caminho: string): Promise<void> =>
    ipcRenderer.invoke('adaptacoes:abrir-arquivo', caminho),
  abrirPasta: (id: number): Promise<void> => ipcRenderer.invoke('adaptacoes:abrir-pasta', id),
  // Retornam a função para cancelar a inscrição
  aoMudarGeracoes: (callback: (geracoes: Geracao[]) => void): (() => void) => {
    const ouvinte = (_event: Electron.IpcRendererEvent, geracoes: Geracao[]): void =>
      callback(geracoes)
    ipcRenderer.on('adaptacoes:geracoes', ouvinte)
    return () => ipcRenderer.removeListener('adaptacoes:geracoes', ouvinte)
  },
  aoConcluir: (callback: (concluida: GeracaoConcluida) => void): (() => void) => {
    const ouvinte = (_event: Electron.IpcRendererEvent, concluida: GeracaoConcluida): void =>
      callback(concluida)
    ipcRenderer.on('adaptacoes:concluida', ouvinte)
    return () => ipcRenderer.removeListener('adaptacoes:concluida', ouvinte)
  }
}

// Botões de minimizar, maximizar e fechar desenhados pela tela (Windows e Linux; no macOS fica a
// barra do sistema). Ver src/main/index.ts.
const janela = {
  controlesProprios: process.platform !== 'darwin',
  minimizar: (): Promise<void> => ipcRenderer.invoke('janela:minimizar'),
  alternarMaximizar: (): Promise<void> => ipcRenderer.invoke('janela:alternar-maximizar'),
  fechar: (): Promise<void> => ipcRenderer.invoke('janela:fechar'),
  maximizada: (): Promise<boolean> => ipcRenderer.invoke('janela:maximizada'),
  // Retorna a função para cancelar a inscrição
  aoMudarMaximizada: (callback: (maximizada: boolean) => void): (() => void) => {
    const ouvinte = (_event: Electron.IpcRendererEvent, maximizada: boolean): void =>
      callback(maximizada)
    ipcRenderer.on('janela:maximizada', ouvinte)
    return () => ipcRenderer.removeListener('janela:maximizada', ouvinte)
  }
}

// Cartas de apresentação por vaga (ver src/main/cartas.ts). A geração segue pelos mesmos
// eventos de adaptacoes (tipo "carta").
const cartas = {
  listarPorVaga: (vagaId: string): Promise<Carta[]> =>
    ipcRenderer.invoke('cartas:listar-por-vaga', vagaId),
  contarPorVaga: (): Promise<Record<string, number>> => ipcRenderer.invoke('cartas:contar-por-vaga'),
  abrir: (id: number): Promise<ResultadoAbrirCarta> => ipcRenderer.invoke('cartas:abrir', id),
  salvar: (id: number, texto: string): Promise<void> =>
    ipcRenderer.invoke('cartas:salvar', id, texto),
  gerar: (pedido: PedidoCarta): Promise<ResultadoGerar> => ipcRenderer.invoke('cartas:gerar', pedido),
  exportarPdf: (id: number): Promise<ResultadoExportar> =>
    ipcRenderer.invoke('cartas:exportar-pdf', id),
  abrirPasta: (id: number): Promise<void> => ipcRenderer.invoke('cartas:abrir-pasta', id)
}

const api = {
  navegador,
  curriculos,
  vagas,
  skills,
  claude,
  adaptacoes,
  cartas,
  setTheme: (theme: 'light' | 'dark' | 'system'): Promise<void> =>
    ipcRenderer.invoke('theme:set', theme),
  janela
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
