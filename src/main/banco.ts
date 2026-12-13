// Banco SQLite local do app, no arquivo jobsmith.db dentro da pasta de dados do app
// (ex.: ~/.config/Jobsmith no Linux). Usa o SQLite embutido no Electron (node:sqlite).
//
// Os nomes de tabelas, colunas e valores guardados ficam em inglês; o resto do código,
// em português. A conversão entre os dois fica nos módulos que usam o banco (ex.: vagas.ts).

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { app } from 'electron'

// Cada item é uma versão do esquema, aplicada uma única vez e em ordem.
// Fase de desenvolvimento: o esquema é editado direto no primeiro item, sem novas migrações.
// Um banco criado antes de uma mudança não é atualizado: apague o jobsmith.db para recriá-lo.
// Depois da primeira versão publicada, mude o banco acrescentando itens no fim.
const MIGRACOES = [
  `
  CREATE TABLE jobs (
    id                TEXT PRIMARY KEY,
    source            TEXT NOT NULL CHECK (source IN ('manual', 'api')),
    status            TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'interested', 'skipped')),
    title             TEXT NOT NULL,
    company           TEXT NOT NULL,
    url               TEXT NOT NULL,
    url_key           TEXT NOT NULL UNIQUE,
    role              TEXT,
    city              TEXT,
    state             TEXT,
    country           TEXT,
    work_mode         TEXT CHECK (work_mode IN ('onsite', 'hybrid', 'remote')),
    description       TEXT,
    site_name         TEXT NOT NULL,
    published_at      TEXT,
    created_at        TEXT NOT NULL,
    status_changed_at TEXT NOT NULL
  );
  CREATE INDEX jobs_source_status ON jobs (source, status);

  CREATE TABLE skills (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    key        TEXT NOT NULL UNIQUE,
    source     TEXT NOT NULL CHECK (source IN ('extracted', 'manual')),
    created_at TEXT NOT NULL
  );
  `
]

let db: DatabaseSync | undefined

// TEMPORÁRIO: rodando pelo código-fonte, o banco fica em Documentos/Jobsmith, uma pasta
// visível, para poder ser aberto por ferramentas em sandbox (ex.: Beekeeper Studio via snap,
// que não acessa pastas ocultas como ~/.config). No app empacotado, fica na pasta de dados.
// Para voltar ao normal, use sempre app.getPath('userData').
function caminhoBanco(): string {
  const pasta = app.isPackaged
    ? app.getPath('userData')
    : join(app.getPath('documents'), 'Jobsmith')
  mkdirSync(pasta, { recursive: true })
  return join(pasta, 'jobsmith.db')
}

function migrar(banco: DatabaseSync): void {
  const { user_version: versao } = banco.prepare('PRAGMA user_version').get() as {
    user_version: number
  }
  for (let i = versao; i < MIGRACOES.length; i++) {
    banco.exec('BEGIN')
    try {
      banco.exec(MIGRACOES[i])
      banco.exec(`PRAGMA user_version = ${i + 1}`)
      banco.exec('COMMIT')
    } catch (erro) {
      banco.exec('ROLLBACK')
      throw erro
    }
  }
}

/** Abre o banco na primeira chamada (e aplica as migrações pendentes) */
export function banco(): DatabaseSync {
  if (!db) {
    db = new DatabaseSync(caminhoBanco())
    db.exec('PRAGMA journal_mode = WAL')
    migrar(db)
  }
  return db
}

export function fecharBanco(): void {
  db?.close()
  db = undefined
}
