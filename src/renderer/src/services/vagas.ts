// Vagas: listagem, vagas puladas, interesses e vagas criadas pelo navegador integrado.
// Ficam no banco SQLite local, lido e gravado pelo processo principal (src/main/vagas.ts).
// Cada vaga tem um status: nova, interesse (aparece em Selecionadas) ou pulada.

import type {
  EdicaoVaga,
  NovaVaga,
  PaginaVagas,
  PeriodoCadastro,
  Vaga,
  VagaManual
} from '../../../shared/vagas'

export type {
  EdicaoVaga,
  Modalidade,
  NovaVaga,
  PaginaVagas,
  PeriodoCadastro,
  StatusVaga,
  Vaga,
  VagaManual
} from '../../../shared/vagas'

/**
 * Lista todas as vagas, manuais e das integrações (sem as puladas), das mais recentes para as
 * mais antigas.
 * `periodo` limita pela data de cadastro.
 */
export function listarVagas(
  page = 1,
  pageSize = 10,
  periodo: PeriodoCadastro = 'todas'
): Promise<PaginaVagas> {
  return window.api.vagas.listar(page, pageSize, periodo)
}

/** Esconde a vaga da listagem (lida e descartada). */
export function pularVaga(vagaId: string): Promise<void> {
  return window.api.vagas.alterarStatus(vagaId, 'pulada')
}

export function desfazerPularVaga(vagaId: string): Promise<void> {
  return window.api.vagas.alterarStatus(vagaId, 'nova')
}

/** Vagas de interesse (Selecionadas), das marcadas mais recentemente para as mais antigas. */
export function listarSelecionadas(): Promise<Vaga[]> {
  return window.api.vagas.listarSelecionadas()
}

/** Ids das vagas de interesse (as que aparecem em Selecionadas). */
export function listarInteresses(): Promise<string[]> {
  return window.api.vagas.listarIdsPorStatus('interesse')
}

export function registrarInteresse(vagaId: string): Promise<void> {
  return window.api.vagas.alterarStatus(vagaId, 'interesse')
}

export function removerInteresse(vagaId: string): Promise<void> {
  return window.api.vagas.alterarStatus(vagaId, 'nova')
}

// ---------------------------------------------------------------------------
// Vagas criadas manualmente pelo navegador integrado (sites sem API oficial).
// Só título e empresa são obrigatórios; ao criar, a vaga já entra em Selecionadas.

export class VagaDuplicadaError extends Error {
  constructor() {
    super('Você já salvou esta vaga.')
  }
}

/** Vaga já salva com este link (manual ou das integrações), ou null. */
export function buscarVagaPorUrl(url: string): Promise<VagaManual | Vaga | null> {
  return window.api.vagas.buscarPorUrl(url)
}

export async function criarVaga(dados: NovaVaga): Promise<VagaManual> {
  const resultado = await window.api.vagas.criar(dados)
  if ('duplicada' in resultado) throw new VagaDuplicadaError()
  return resultado.vaga
}

export function listarVagasManuais(): Promise<VagaManual[]> {
  return window.api.vagas.listarManuais()
}

/** Edita os dados de uma vaga (o link não muda). Devolve a vaga atualizada. */
export function editarVaga(vagaId: string, dados: EdicaoVaga): Promise<Vaga> {
  return window.api.vagas.editar(vagaId, dados)
}

/**
 * Exclui uma vaga, junto com os currículos adaptados, as cartas e as palavras-chave
 * dela. Os arquivos já gerados continuam na pasta de adaptados.
 */
export function excluirVaga(vagaId: string): Promise<void> {
  return window.api.vagas.excluir(vagaId)
}
