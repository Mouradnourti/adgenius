// SQLite through Node's built-in driver (node:sqlite): no native module to compile.
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { DATA_DIR } from './config.js'

const file = process.env.ADGENIUS_DB || path.join(DATA_DIR, 'adgenius.db')
export const db = new DatabaseSync(file)

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS creatives (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  tool TEXT NOT NULL CHECK (tool IN ('script','copy','flow','keywords')),
  content TEXT NOT NULL,
  inputs TEXT NOT NULL DEFAULT '{}',
  folder TEXT NOT NULL DEFAULT 'General',
  tags TEXT NOT NULL DEFAULT '[]',
  favorite INTEGER NOT NULL DEFAULT 0,
  engine TEXT NOT NULL DEFAULT 'template',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS creatives_user ON creatives(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS generations (
  id INTEGER PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  tool TEXT NOT NULL,
  engine TEXT NOT NULL,
  ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS generations_user ON generations(user_id, created_at);
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  owner TEXT NOT NULL,
  file TEXT NOT NULL,
  mime TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`)

export const one = (sql, ...args) => db.prepare(sql).get(...args)
export const all = (sql, ...args) => db.prepare(sql).all(...args)
export const run = (sql, ...args) => db.prepare(sql).run(...args)

export function creativeOut(row) {
  return { ...row, inputs: JSON.parse(row.inputs), tags: JSON.parse(row.tags), favorite: !!row.favorite }
}

export function userOut(row) {
  return row && { id: row.id, email: row.email, name: row.name, brand: JSON.parse(row.brand || '{}'), created_at: row.created_at }
}
