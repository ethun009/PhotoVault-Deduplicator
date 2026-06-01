import sqlite3 from 'sqlite3'
import { open } from 'sqlite'
import { join } from 'path'
import { app } from 'electron'
import fs from 'fs'

let dbPromise

export async function initDB() {
  const dbPath = join(app.getPath('userData'), 'photovault.db')
  
  if (!fs.existsSync(app.getPath('userData'))) {
    fs.mkdirSync(app.getPath('userData'), { recursive: true })
  }

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  })
  
  await db.exec('PRAGMA journal_mode = WAL;')

  await db.exec(`
    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      status TEXT,
      configuration TEXT
    );

    CREATE TABLE IF NOT EXISTS folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT UNIQUE NOT NULL,
      access_level TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT UNIQUE NOT NULL,
      size INTEGER,
      folder_id INTEGER,
      state TEXT DEFAULT 'active',
      FOREIGN KEY(folder_id) REFERENCES folders(id)
    );

    CREATE TABLE IF NOT EXISTS file_index (
      file_id INTEGER PRIMARY KEY,
      path_hash TEXT NOT NULL,
      last_modified INTEGER NOT NULL,
      file_size INTEGER NOT NULL,
      quick_fingerprint TEXT NOT NULL,
      FOREIGN KEY(file_id) REFERENCES files(id)
    );

    CREATE TABLE IF NOT EXISTS hashes (
      file_id INTEGER PRIMARY KEY,
      sha256 TEXT,
      phash TEXT,
      FOREIGN KEY(file_id) REFERENCES files(id)
    );

    CREATE TABLE IF NOT EXISTS sidecars (
      file_id INTEGER PRIMARY KEY,
      metadata TEXT,
      FOREIGN KEY(file_id) REFERENCES files(id)
    );

    CREATE TABLE IF NOT EXISTS duplicate_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_mode TEXT NOT NULL,
      confidence_score REAL
    );

    CREATE TABLE IF NOT EXISTS file_groups (
      group_id INTEGER,
      file_id INTEGER,
      PRIMARY KEY (group_id, file_id),
      FOREIGN KEY(group_id) REFERENCES duplicate_groups(id),
      FOREIGN KEY(file_id) REFERENCES files(id)
    );

    CREATE TABLE IF NOT EXISTS operations_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      original_path TEXT NOT NULL,
      trash_path TEXT,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `)
  
  // Clean previous scan session results on fresh launch (keep operations_log)
  await db.exec(`
    DELETE FROM scans;
    DELETE FROM file_groups;
    DELETE FROM duplicate_groups;
    DELETE FROM hashes;
    DELETE FROM sidecars;
    DELETE FROM file_index;
    DELETE FROM files;
    DELETE FROM folders;
  `)
  
  return db
}

export function getDB() {
  if (!dbPromise) {
    dbPromise = initDB()
  }
  return dbPromise
}
