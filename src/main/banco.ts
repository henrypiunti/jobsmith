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
// Para mudar o banco, acrescente um item no fim: os bancos já criados recebem só o que falta.
// Não edite um item já aplicado (um banco existente não seria atualizado).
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
  `,
  // Currículos adaptados por vaga (ver adaptacoes.ts). O texto fica no arquivo de file_path;
  // base_text guarda o texto do currículo base usado, para comparar na revisão.
  // changes, cuts e gaps são listas em JSON.
  `
  CREATE TABLE resume_adaptations (
    id          INTEGER PRIMARY KEY,
    job_id      TEXT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    version     INTEGER NOT NULL,
    base_resume TEXT NOT NULL,
    base_text   TEXT NOT NULL,
    instruction TEXT,
    language    TEXT NOT NULL,
    file_path   TEXT NOT NULL,
    changes     TEXT NOT NULL,
    cuts        TEXT NOT NULL,
    gaps        TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    UNIQUE (job_id, version)
  );
  `,
  // Palavras-chave de cada vaga, extraídas pelo Claude Code na primeira adaptação e reusadas
  // (ver palavras-chave.ts); aliases é uma lista em JSON. E as cartas de apresentação por vaga
  // (ver cartas.ts): o texto fica no arquivo de file_path; adaptation_id é a versão do
  // currículo usada como fonte.
  `
  CREATE TABLE job_keywords (
    id       INTEGER PRIMARY KEY,
    job_id   TEXT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    term     TEXT NOT NULL,
    aliases  TEXT NOT NULL,
    kind     TEXT NOT NULL CHECK (kind IN ('technology', 'skill', 'role')),
    required INTEGER NOT NULL CHECK (required IN (0, 1)),
    position INTEGER NOT NULL,
    UNIQUE (job_id, term)
  );

  CREATE TABLE cover_letters (
    id            INTEGER PRIMARY KEY,
    job_id        TEXT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    adaptation_id INTEGER REFERENCES resume_adaptations (id) ON DELETE SET NULL,
    version       INTEGER NOT NULL,
    instruction   TEXT,
    language      TEXT NOT NULL,
    file_path     TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    UNIQUE (job_id, version)
  );
  `,
  // "Onde usei" das skills manuais: texto livre curto (ex.: "Projeto X na Acme, 2024"), usado
  // na adaptação do currículo para saber onde a skill pode entrar (ver adaptacoes.ts).
  `
  ALTER TABLE skills ADD COLUMN context TEXT;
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
    // O SQLite vem com as chaves estrangeiras desligadas, e a escolha vale por conexão.
    // Ligadas, excluir uma vaga apaga junto as adaptações, cartas e palavras-chave dela
    // (ON DELETE CASCADE).
    db.exec('PRAGMA foreign_keys = ON')
    migrar(db)
  }
  return db
}

export function fecharBanco(): void {
  db?.close()
  db = undefined
}
