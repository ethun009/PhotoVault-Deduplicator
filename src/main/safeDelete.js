import fs from 'fs'
import path from 'path'
import os from 'os'
import { getDB } from './db.js'

export const TRASH_DIR = path.join(os.homedir(), '.photovault', 'trash')

// Phase 1: Mark for Deletion
export async function markForDeletion(fileIds) {
  const db = await getDB()
  
  // Update state to 'marked'
  const placeholders = fileIds.map(() => '?').join(',')
  await db.run(
    `UPDATE files SET state = 'marked' WHERE id IN (${placeholders})`,
    fileIds
  )
}

// Phase 2: Confirm Batch and Physical Move
export async function confirmBatchDelete() {
  const db = await getDB()
  
  if (!fs.existsSync(TRASH_DIR)) {
    fs.mkdirSync(TRASH_DIR, { recursive: true })
  }

  // Get all marked files
  const markedFiles = await db.all(`SELECT id, path FROM files WHERE state = 'marked'`)

  for (const file of markedFiles) {
    try {
      if (fs.existsSync(file.path)) {
        const ext = path.extname(file.path)
        const base = path.basename(file.path, ext)
        const safeName = `${base}_${Date.now()}${ext}`
        const trashPath = path.join(TRASH_DIR, safeName)

        // Physical move
        await fs.promises.rename(file.path, trashPath)

        // Log operation
        await db.run(
          `INSERT INTO operations_log (action, original_path, trash_path) VALUES (?, ?, ?)`,
          ['MOVE_TO_TRASH', file.path, trashPath]
        )

        // Update DB state
        await db.run(
          `UPDATE files SET state = 'trashed' WHERE id = ?`,
          [file.id]
        )
      } else {
        // File already gone physically, update state
        await db.run(
          `UPDATE files SET state = 'trashed' WHERE id = ?`,
          [file.id]
        )
      }
    } catch (err) {
      console.error(`Failed to move file ${file.path} to trash:`, err)
    }
  }
}

// Undo System
export async function undoLastAction() {
  const db = await getDB()
  
  // Get the most recent move
  const lastOp = await db.get(
    `SELECT * FROM operations_log ORDER BY id DESC LIMIT 1`
  )

  if (!lastOp || lastOp.action !== 'MOVE_TO_TRASH') return false

  try {
    if (fs.existsSync(lastOp.trash_path)) {
      // Ensure target dir exists
      const targetDir = path.dirname(lastOp.original_path)
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true })
      }

      await fs.promises.rename(lastOp.trash_path, lastOp.original_path)

      // Revert DB state
      await db.run(
        `UPDATE files SET state = 'active' WHERE path = ?`,
        [lastOp.original_path]
      )

      // Remove log entry
      await db.run(`DELETE FROM operations_log WHERE id = ?`, [lastOp.id])

      return true
    }
  } catch (err) {
    console.error(`Failed to undo action for ${lastOp.original_path}:`, err)
  }
  return false
}
